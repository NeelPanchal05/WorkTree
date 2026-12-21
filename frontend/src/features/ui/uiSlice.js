import { createSlice } from '@reduxjs/toolkit';

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem('WorkTree_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'light';
};

let toastSeq = 0;

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    theme: getInitialTheme(),
    toasts: [],
  },
  reducers: {
    toggleTheme(state) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('WorkTree_theme', state.theme);
      } catch {
        // Ignore storage errors
      }
    },
    addToast(state, action) {
      toastSeq += 1;
      state.toasts.push({
        id: toastSeq,
        type: action.payload.type || 'info',
        message: action.payload.message,
      });
    },
    removeToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const { toggleTheme, addToast, removeToast } = uiSlice.actions;

export const notify = (message, type = 'success') => (dispatch) => {
  dispatch(addToast({ message, type }));
};

export default uiSlice.reducer;