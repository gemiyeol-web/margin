function normalizeCategoriesArray(raw) {
            return raw.map(i => typeof i === 'string' ? { name: i, color: '#64748B' } : i);
        }

        function escapeHtml(str) {
            if (str === null || str === undefined) return '';
            return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
        }

        {{shared:toast.js}}


        function openConfirmModal(title, message, onConfirm) {
            const modal = document.getElementById('confirmModal');
            document.getElementById('confirmModalTitle').textContent = title;
            document.getElementById('confirmModalMessage').textContent = message;
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            document.getElementById('confirmModalOk').onclick = () => { modal.classList.add('hidden'); modal.classList.remove('flex'); if(onConfirm) onConfirm(); };
            document.getElementById('confirmModalCancel').onclick = () => { modal.classList.add('hidden'); modal.classList.remove('flex'); };
        }

        window.onload = function() {
            loadAllStorage();
            populateCategoryDropdowns();
            if (!loadSimDraft()) {
                resetSimForm(false);
            }
            renderProductList();
        };
    