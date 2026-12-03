// Shop and admin panel keep separate logins, so both can be open in one browser
const isAdminPortal = () => window.location.pathname.startsWith('/admin');

export const tokenKey = () => (isAdminPortal() ? 'fenaria_admin_token' : 'fenaria_token');
export const userKey = () => (isAdminPortal() ? 'fenaria_admin_user' : 'fenaria_user');
