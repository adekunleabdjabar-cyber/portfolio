import { api } from '/js/services/api.js';
import { h } from '/js/utils.js';
import { toast, field, input, pageHeader, errorList } from '../ui.js';

export async function render(root, { user }) {
  const current = input({ type: 'password', autocomplete: 'current-password' });
  const next = input({ type: 'password', autocomplete: 'new-password', minlength: 10 });
  const confirm = input({ type: 'password', autocomplete: 'new-password' });
  const err = h('div', { class: 'form-error', role: 'alert', hidden: true });
  const btn = h('button', { class: 'btn btn--primary', type: 'submit', text: 'Change password' });

  root.append(
    pageHeader('Account'),
    h('form', { class: 'card fieldset', novalidate: true, onsubmit: async (e) => {
      e.preventDefault(); err.hidden = true;
      if (next.value.length < 10) { err.textContent = 'New password must be at least 10 characters.'; err.hidden = false; return; }
      if (next.value !== confirm.value) { err.textContent = 'New passwords do not match.'; err.hidden = false; return; }
      btn.disabled = true;
      try { await api.changePassword(current.value, next.value); current.value = next.value = confirm.value = ''; toast('Password updated'); }
      catch (ex) { err.textContent = errorList(ex); err.hidden = false; } finally { btn.disabled = false; }
    } },
      h('h2', { text: 'Change password' }),
      h('p', { class: 'hint', text: `Signed in as ${user.username} (${user.email}).` }),
      err,
      h('div', { class: 'form-grid' }, field('Current password', current), field('New password', next, 'At least 10 characters.'), field('Confirm new password', confirm), h('div', {}, btn))));
  return undefined;
}
