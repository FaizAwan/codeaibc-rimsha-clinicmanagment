/*
  common.js - Small helpers shared by all dashboard pages:
  toast messages, modal dialog, escaping HTML, formatting dates and money.
*/

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2500);
}

function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function money(n) {
  return '$' + Number(n || 0).toFixed(2);
}

// Modal dialog: returns a promise that resolves with the form values or null
function openModal(title, fieldsHtml, onSubmit) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop no-print';
  backdrop.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <h2>${esc(title)}</h2>
      <form class="form" id="modal-form">
        ${fieldsHtml}
        <p class="error" id="modal-error"></p>
        <div class="modal-actions">
          <button type="button" class="btn btn-light" id="modal-cancel">Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(backdrop);

  const close = () => backdrop.remove();
  backdrop.querySelector('#modal-cancel').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });

  backdrop.querySelector('#modal-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const values = {};
    formData.forEach((v, k) => values[k] = v.trim ? v.trim() : v);
    const error = onSubmit(values);
    if (error) {
      backdrop.querySelector('#modal-error').textContent = error;
    } else {
      close();
    }
  });
  return close;
}

// Confirm dialog for deletes
function confirmDelete(text) {
  return window.confirm(text || 'Are you sure you want to delete this record?');
}