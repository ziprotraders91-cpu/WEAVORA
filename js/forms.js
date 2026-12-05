/**
 * Forms Module - Form Handling, Validation, and Input Helpers
 */
export const Forms = {
    reset(formId) {
        const form = document.getElementById(formId);
        if (form) {
            form.reset();
        }
    },

    validate(formId, requiredFields = []) {
        const form = document.getElementById(formId);
        if (!form) {
            return { valid: false, error: 'Form not found' };
        }

        for (const field of requiredFields) {
            const input = form.querySelector(`[name="${field}"]`) || document.getElementById(field);
            if (!input) {
                return { valid: false, field, error: `${field} field is missing` };
            }
            if (!String(input.value || '').trim()) {
                return { valid: false, field, error: `${field} is required` };
            }
        }

        return { valid: true };
    },

    getValues(formId) {
        const form = document.getElementById(formId);
        if (!form) return {};

        const values = {};
        const elements = form.elements;

        for (let i = 0; i < elements.length; i++) {
            const el = elements[i];
            const key = el.name || el.id;
            if (!key || el.type === 'submit' || el.type === 'button') continue;

            if (el.type === 'checkbox') {
                values[key] = el.checked;
            } else if (el.type === 'radio') {
                if (el.checked) values[key] = el.value;
            } else {
                values[key] = el.value;
            }
        }

        return values;
    },

    setValues(formId, values = {}) {
        const form = document.getElementById(formId);
        if (!form) return false;

        for (const [name, value] of Object.entries(values)) {
            const input = form.querySelector(`[name="${name}"]`) || document.getElementById(name);
            if (!input) continue;

            if (input.type === 'checkbox') {
                input.checked = Boolean(value);
            } else {
                input.value = value ?? '';
            }
        }

        return true;
    },

    clearInputs(target) {
        if (!target) return;

        let elements;
        if (Array.isArray(target)) {
            target.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            return;
        }

        if (target.startsWith('#') || target.startsWith('.') || target.startsWith('[')) {
            elements = document.querySelectorAll(target);
        } else {
            elements = document.querySelectorAll(`#${target} input, #${target} select, #${target} textarea`);
        }

        elements.forEach(el => {
            if (el.type === 'checkbox' || el.type === 'radio') {
                el.checked = false;
            } else if (el.tagName === 'SELECT') {
                el.selectedIndex = 0;
            } else {
                el.value = '';
            }
        });
    }
};
