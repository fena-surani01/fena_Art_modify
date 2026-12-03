// Ask a guest to log in: opens the LoginPrompt card (components/LoginPrompt.jsx) with this message.
// `from` = page to open after login (defaults to the current page).
const askLogin = (message = 'Please login to continue.', from) => {
    window.dispatchEvent(new CustomEvent('login:required', { detail: { message, from } }));
};

// Customer pages that need an account, with the message guests see
export const LOGIN_PAGES = {
    '/cart': 'Please login to view your bag.',
    '/checkout': 'Please login to checkout.',
    '/orders': 'Please login to see your orders.',
    '/custom-art': 'Please login to request custom art.'
};

export const loginMessageFor = (path) => {
    const key = Object.keys(LOGIN_PAGES).find((p) => path === p || path.startsWith(`${p}/`));
    return key ? LOGIN_PAGES[key] : null;
};

export default askLogin;
