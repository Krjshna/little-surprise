import { useEffect, useState } from 'react';
import { loadMosaicModel, prefetchMosaic, type MosaicModel } from '../utils/mosaic';

type MosaicState =
  | { status: 'loading'; model: null; error: null }
  | { status: 'ready'; model: MosaicModel; error: null }
  | { status: 'error'; model: null; error: string };

/** Loads the cached word-mosaic model and keeps the browser responsive. */
export function useMosaicModel(): MosaicState {
  const [state, setState] = useState<MosaicState>({
    status: 'loading',
    model: null,
    error: null,
  });

  useEffect(() => {
    let alive = true;
    prefetchMosaic();
    loadMosaicModel()
      .then((model) => {
        if (alive) setState({ status: 'ready', model, error: null });
      })
      .catch((error: unknown) => {
        if (!alive) return;
        setState({
          status: 'error',
          model: null,
          error: error instanceof Error ? error.message : 'Could not build the portrait.',
        });
      });
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
