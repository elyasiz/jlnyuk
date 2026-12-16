export const confirm = async (title: string, message: string, _ok: string, _destructive = false) =>
  window.confirm(`${title}\n\n${message}`);
export const notify = (title: string, message = '') => window.alert(`${title}\n${message}`);
