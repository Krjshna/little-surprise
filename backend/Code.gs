// Deploy as a web app executing as the owner. Only invite() runs manually.
const folderName = 'Little Surprise - Shared Smiles';
const site = 'https://krjshna.github.io/little-surprise/';

function privateFolder_() {
  const folders = DriveApp.getFoldersByName(folderName);
  const folder = folders.next();
  if (folders.hasNext() || folder.getSharingAccess() !== DriveApp.Access.PRIVATE ||
      folder.getEditors().length || folder.getViewers().length ||
      folder.getOwner().getEmail() !== Session.getEffectiveUser().getEmail()) {
    throw Error('Expected one owner-only folder');
  }
  return folder;
}

// Issue a single replacement invitation. The token travels only by private
// email and URL fragment. Never log it or include it in a public build.
function invite() {
  privateFolder_();
  const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const record = { digest: digest_(token), expires: Date.now() + 7 * 86400000, attempts: 0 };
    PropertiesService.getScriptProperties().setProperty('invitation', JSON.stringify(record));
    mail_('Your private Little Surprise invitation', site + '#invite=' + token +
      '\n\nValid for seven days, one photo and one answer. Forward privately. Creating another invitation revokes this one.');
  } finally {
    lock.releaseLock();
  }
}

function digest_(token) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));
}

function mail_(subject, body) {
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), subject, body);
}

function response_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

// Called under the script lock only after a visitor chooses to share.
// Six slots bound both issuance per rolling day and stored session data.
// The owner's emailed invitation has a separate slot.
function guestPass_(props) {
  const now = Date.now();
  for (let slot = 0; slot < 6; slot++) {
    const key = 'guest_' + slot;
    const record = JSON.parse(props.getProperty(key) || '{}');
    if (record.expires > now) continue;
    const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    props.setProperty(key, JSON.stringify({
      digest: digest_(token), expires: now + 86400000, attempts: 0
    }));
    return response_({ ok: true, pass: slot + '.' + token });
  }
  return response_({ ok: false });
}

// Accept only bounded browser JPEGs. Check marker lengths, frame size,
// scan data and the final EOI marker before constructing a Drive blob.
function jpeg_(encoded) {
  if (typeof encoded !== 'string' || encoded.length > 400000 || encoded.length % 4 ||
      /[^A-Za-z0-9+/=]/.test(encoded)) throw Error('Invalid encoding');
  const bytes = Utilities.base64Decode(encoded);
  const byte = i => bytes[i] & 255;
  const word = i => byte(i) * 256 + byte(i + 1);
  const end = bytes.length - 2;
  if (bytes.length < 512 || bytes.length > 300000 || word(0) !== 0xffd8 ||
      word(end) !== 0xffd9) throw Error('Invalid JPEG');
  let frame = false;
  let quantized = false;
  let huffman = false;
  for (let i = 2; i < end;) {
    if (byte(i++) !== 255) break;
    const tag = byte(i++);
    const length = word(i);
    if (length < 2 || i + length > end) break;
    if (tag === 0xdb) quantized = true;
    if (tag === 0xc4) huffman = true;
    if (tag === 0xc0 || tag === 0xc2) {
      const height = word(i + 3);
      const width = word(i + 5);
      if (length < 11 || byte(i + 2) !== 8 || Math.min(width, height) < 1 ||
          Math.max(width, height) > 1280 || Math.min(width, height) > 960) break;
      frame = true;
    }
    i += length;
    if (tag === 0xda) {
      if (!frame || !quantized || !huffman || length < 8 || end - i < 32) break;
      for (let j = i; j < end; j++) {
        if (word(j) === 0xffd9 || word(j) === 0xffd8) throw Error('Unexpected JPEG boundary');
      }
      return bytes;
    }
  }
  throw Error('Malformed JPEG');
}

function doPost(e) {
  const denied = () => response_({ ok: false });
  const lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || e.contentLength > 401000 ||
        e.postData.type.split(';')[0] !== 'text/plain' || e.postData.contents.length > 401000) return denied();
    const data = JSON.parse(e.postData.contents);
    const { kind, id, invite, jpeg } = data;
    // Previously opened pages only offered D and omitted the answer field.
    const answer = data.answer === undefined ? 'd' : data.answer;
    if (kind === 'answer' && (typeof answer !== 'string' || !/^[abcd]$/.test(answer))) return denied();
    const props = PropertiesService.getScriptProperties();
    if (props.getProperty('disabled') === 'true') return denied();
    if (kind === 'start') {
      if (Object.keys(data).length !== 1 || !lock.tryLock(8000)) return denied();
      return guestPass_(props);
    }
    if (!['photo', 'answer', 'deletion'].includes(kind) ||
        typeof id !== 'string' || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id) ||
        typeof invite !== 'string' || !/^(?:[0-5]\.)?[a-f0-9]{64}$/.test(invite) ||
        (kind !== 'photo' && jpeg !== undefined)) return denied();
    const guest = invite.includes('.');
    const key = guest ? 'guest_' + invite[0] : 'invitation';
    const digest = digest_(invite.slice(-64));
    if (JSON.parse(props.getProperty(key) || '{}').digest !== digest) return denied();
    if (!lock.tryLock(8000)) return denied();
    const record = JSON.parse(props.getProperty(key) || '{}');
    if (record.digest !== digest || Date.now() > record.expires || record.attempts >= 16) return denied();
    const save = () => props.setProperty(key, JSON.stringify(record));
    const confirmed = () => response_({ ok: true, kind, id });
    record.attempts++;
    save();
    if (record[kind]) return record[kind] === id ? confirmed() : denied();
    if (kind === 'photo') {
      if (record.reserved && record.reserved !== id) return denied();
      const bytes = jpeg_(jpeg);
      const folder = privateFolder_();
      if (!record.reserved) {
        record.reserved = id;
        record.name = 'smile_' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMdd_HHmmss') + '_' + id + '.jpg';
        record.content = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes));
        save();
      }
      if (Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)) !== record.content) return denied();
      const existing = folder.getFilesByName(record.name);
      if (guest && !existing.hasNext()) {
        const files = folder.getFiles();
        let count = 0;
        while (files.hasNext()) {
          files.next();
          if (++count >= 24) return denied();
        }
      }
      const file = existing.hasNext() ? existing.next() :
        folder.createFile(Utilities.newBlob(bytes, 'image/jpeg', record.name));
      if (file.getSize() !== bytes.length || file.getSharingAccess() !== DriveApp.Access.PRIVATE ||
          file.getEditors().length || file.getViewers().length) return denied();
      record.photo = id;
      save();
      try {
        mail_('💗 A smile has been delivered!', 'A photograph was voluntarily shared through the Little Surprise website.\n' +
          file.getDateCreated().toISOString() + '\n' + file.getUrl());
      } catch (error) { /* Storage succeeded independently of the optional email. */ }
    } else {
      if (kind === 'deletion' && record.photo !== id) return denied();
      if (record.sending === kind) return denied();
      record.sending = kind;
      save();
      try {
        if (kind === 'answer') {
          const choices = { a: 'Sleeping again', b: 'Watching reels for 5 hours',
            c: 'Eating something tasty', d: 'Annoying Krishna' };
          const choice = answer.toUpperCase() + '. ' + choices[answer];
          mail_('💌 Little Surprise · ' + choice,
            'A visitor chose to share this answer with you.\n\nWhat is the best medicine for boredom?\n' + choice);
        } else {
          mail_('Please delete a shared smile', 'A deletion was requested for ' + record.name);
        }
        record[kind] = id;
      } finally {
        delete record.sending;
        save();
      }
    }
    return confirmed();
  } catch (error) {
    return denied();
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}
