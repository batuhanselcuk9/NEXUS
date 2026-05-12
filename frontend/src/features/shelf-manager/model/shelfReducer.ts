import { ShelfState, ShelfAction } from '@/entities/shelf/model/types';

/**
 * Shelf Reducer - Central state management for user's book shelves.
 * Uses useReducer pattern for complex multi-step state transitions
 * (add, move between shelves, remove) instead of multiple useState calls.
 */
export function shelfReducer(state: ShelfState, action: ShelfAction): ShelfState {
  switch (action.type) {
    case 'SET_SHELVES':
      return {
        ...state,
        read: action.payload.read,
        reading: action.payload.reading,
        wishlist: action.payload.wishlist,
        isLoading: false,
        error: null,
      };

    case 'ADD_TO_SHELF':
      return {
        ...state,
        [action.payload.shelfType]: [
          ...state[action.payload.shelfType],
          action.payload.item,
        ],
        error: null,
      };

    case 'MOVE_BOOK': {
      const { itemId, from, to } = action.payload;
      const item = state[from].find((i) => i.id === itemId);
      if (!item) return state;

      return {
        ...state,
        [from]: state[from].filter((i) => i.id !== itemId),
        [to]: [
          ...state[to],
          {
            ...item,
            shelfType: to,
            finishedAt: to === 'read' ? new Date().toISOString() : undefined,
          },
        ],
        error: null,
      };
    }

    case 'REMOVE_FROM_SHELF':
      return {
        ...state,
        [action.payload.shelfType]: state[action.payload.shelfType].filter(
          (i) => i.id !== action.payload.itemId
        ),
        error: null,
      };

    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };

    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };

    case 'ROLLBACK':
      return { ...action.payload };

    default:
      return state;
  }
}

export const initialShelfState: ShelfState = {
  read: [],
  reading: [],
  wishlist: [],
  isLoading: true,
  error: null,
};
