// The roles of the webapp, as the backend knows them (labels live in the
// admin locales under "roles"). ADMINISTRATOR can do everything; MANAGER the
// same except touch administrators or delete/deactivate other managers;
// EDITOR edits the website; EMPLOYEE and CLIENT only have the dashboard and
// their own settings.
export const ROLES = ['ADMINISTRATOR', 'MANAGER', 'EDITOR', 'EMPLOYEE', 'CLIENT'];

/** The website's pages and the list: administrators, managers and editors. */
export const canEditSite = (role) => ['ADMINISTRATOR', 'MANAGER', 'EDITOR'].includes(role);

/** Settings for the whole webapp (writing style, API status): administrators. */
export const isAdministrator = (role) => role === 'ADMINISTRATOR';

/** The users page: administrators and managers. */
export const canManageUsers = (role) => role === 'ADMINISTRATOR' || role === 'MANAGER';
