function setCategoryFilter(catName) {
            activeCategoryFilter = catName;
            renderCategoryFilterPills();
            renderProductList();
        }

        function openCategoryModal() {
            assignNextUnusedColorToNewInput();
            renderPaletteReferenceChips();
            renderCategoryManagerList();
            const modal = document.getElementById('categoryModal');
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        }

        function closeCategoryModal() {
            const modal = document.getElementById('categoryModal');
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }

        function syncNewCatColorFromPicker(hexVal) {
            document.getElementById('newCatColorText').value = hexVal.toUpperCase();
        }

        function syncNewCatColorFromText(textVal) {
            const parsed = parseColorToHex(textVal);
            if (parsed) document.getElementById('newCatColorPicker').value = parsed;
        }

        function assignNextUnusedColorToNewInput() {
            const nextColor = getNextUnusedColor();
            document.getElementById('newCatColorPicker').value = nextColor;
            document.getElementById('newCatColorText').value = nextColor;
        }

        function selectPresetColorForNew(hexVal) {
            document.getElementById('newCatColorPicker').value = hexVal;
            document.getElementById('newCatColorText').value = hexVal;
        }

        function renderPaletteReferenceChips() {
            const container = document.getElementById('colorPaletteChips');
            if (!container) return;
            const usedSet = new Set(categories.map(c => (c.color || '').toUpperCase()));

            container.innerHTML = PRESET_PALETTE.map(p => {
                const isUsed = usedSet.has(p.hex.toUpperCase());
                return `
                    <button type="button" onclick="selectPresetColorForNew('${p.hex}')"
                            class="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white flex items-center gap-1.5 shadow-2xs hover:scale-105 transition"
                            style="background-color: ${p.hex};" title="${p.name} (${p.hex})">
                        <span>${p.name}</span>
                        ${isUsed ? '<span class="w-1.5 h-1.5 rounded-full bg-white"></span>' : ''}
                    </button>
                `;
            }).join('');
        }

        function renderCategoryManagerList() {
            const listEl = document.getElementById('categoryManagerList');
            listEl.innerHTML = categories.map((cat, idx) => {
                const count = products.filter(p => (p.category || '미분류') === cat.name).length;
                const isDefaultUncategorized = cat.name === '미분류';
                return `
                    <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div class="flex items-center gap-2 flex-1">
                            <input type="color" id="catColorPicker_${idx}" value="${cat.color}" oninput="document.getElementById('catColorText_${idx}').value = this.value.toUpperCase()" class="w-7 h-7 rounded cursor-pointer border border-slate-300 bg-white p-0.5 shrink-0">
                            <input type="text" id="catColorText_${idx}" value="${cat.color}" oninput="const h = parseColorToHex(this.value); if(h) document.getElementById('catColorPicker_${idx}').value = h;" class="w-24 px-2 py-1 text-[11px] font-mono font-bold bg-white border border-slate-300 rounded-lg text-slate-700">
                            <input type="text" id="catEditInput_${idx}" value="${escapeHtml(cat.name)}" ${isDefaultUncategorized ? 'readonly' : ''} class="w-full px-2.5 py-1 text-xs font-bold ${isDefaultUncategorized ? 'bg-transparent text-slate-500' : 'bg-white border border-slate-300 rounded-lg text-slate-800'}">
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <span class="text-[11px] text-slate-400 mr-1">${count}개</span>
                            <button onclick="updateCategoryItem(${idx})" class="px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition">저장</button>
                            ${!isDefaultUncategorized ? `<button onclick="deleteCategory(${idx})" class="px-2.5 py-1 rounded-lg text-xs font-bold bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition">삭제</button>` : `<span class="text-[10px] text-slate-400 px-1.5">기본</span>`}
                        </div>
                    </div>
                `;
            }).join('');
        }

        function addCategory() {
            const input = document.getElementById('newCategoryInput');
            const name = input.value.trim();
            if (!name) { showToast('카테고리 이름을 입력해주세요.', 'warning'); return; }
            if (categories.some(c => c.name === name)) { showToast('이미 존재하는 카테고리입니다.', 'warning'); return; }

            const rawColorText = document.getElementById('newCatColorText').value;
            let hexColor = parseColorToHex(rawColorText) || document.getElementById('newCatColorPicker').value || getNextUnusedColor();

            categories.push({ name, color: hexColor.toUpperCase() });
            input.value = '';
            saveCategoriesToStorage();
            populateCategoryDropdowns();
            assignNextUnusedColorToNewInput();
            renderPaletteReferenceChips();
            renderCategoryManagerList();
            renderProductList();
            showToast(`'${name}' 카테고리가 추가되었습니다.`, 'success');
        }

        function updateCategoryItem(idx) {
            const oldCat = categories[idx];
            const nameInput = document.getElementById(`catEditInput_${idx}`);
            const colorTextInput = document.getElementById(`catColorText_${idx}`);
            const colorPickerInput = document.getElementById(`catColorPicker_${idx}`);

            const newName = oldCat.name === '미분류' ? '미분류' : (nameInput ? nameInput.value.trim() : oldCat.name);
            if (!newName) { showToast('카테고리 이름을 비워둘 수 없습니다.', 'warning'); return; }

            const parsedHex = parseColorToHex(colorTextInput?.value) || colorPickerInput?.value || oldCat.color;
            const oldName = oldCat.name;

            categories[idx] = { name: newName, color: parsedHex.toUpperCase() };

            if (oldName !== newName) {
                products.forEach(p => { if (p.category === oldName) p.category = newName; });
                if (activeCategoryFilter === oldName) activeCategoryFilter = newName;
            }

            saveCategoriesToStorage();
            saveProductsToStorage();
            populateCategoryDropdowns();
            renderPaletteReferenceChips();
            renderCategoryManagerList();
            renderProductList();
            showToast(`'${newName}' 카테고리 설정이 저장되었습니다.`, 'success');
        }

        function autoAssignUniqueColorsAll() {
            categories.forEach((cat, idx) => {
                cat.color = (idx < PRESET_PALETTE.length ? PRESET_PALETTE[idx].hex : hslToHex((idx * 137.508) % 360, 70, 45)).toUpperCase();
            });
            saveCategoriesToStorage();
            populateCategoryDropdowns();
            renderPaletteReferenceChips();
            renderCategoryManagerList();
            renderProductList();
            showToast('모든 카테고리에 겹치지 않는 색상이 자동 배정되었습니다.', 'success');
        }

        function deleteCategory(idx) {
            const targetCat = categories[idx];
            if (!targetCat || targetCat.name === '미분류') return;

            openConfirmModal('카테고리 삭제', `'${targetCat.name}' 카테고리를 삭제하시겠습니까?`, () => {
                categories.splice(idx, 1);
                products.forEach(p => { if (p.category === targetCat.name) p.category = '미분류'; });
                if (activeCategoryFilter === targetCat.name) activeCategoryFilter = '전체';
                saveCategoriesToStorage();
                saveProductsToStorage();
                populateCategoryDropdowns();
                renderPaletteReferenceChips();
                renderCategoryManagerList();
                renderProductList();
                showToast('삭제되었습니다.', 'info');
            });
        }

        // Unit Picker Handling
        function toggleUnitPicker(dropdownId) {
            const el = document.getElementById(dropdownId);
            if (!el) return;
            const isHidden = el.classList.contains('hidden');
            document.querySelectorAll('.unit-picker-dropdown').forEach(d => d.classList.add('hidden'));
            document.getElementById('sim_unitPickerDropdown')?.classList.add('hidden');
            document.getElementById('edit_unitPickerDropdown')?.classList.add('hidden');
            if (isHidden) {
                el.classList.remove('hidden');
            }
        }

        function selectUnit(dropdownIdOrContext, unitVal) {
            if (dropdownIdOrContext === 'sim') {
                document.getElementById('sim_sizeUnit').value = unitVal;
                document.getElementById('sim_unitPickerDropdown').classList.add('hidden');
                calculateSim('salePrice');
                saveSimDraft();
            } else if (dropdownIdOrContext === 'edit') {
                document.getElementById('edit_sizeUnit').value = unitVal;
                document.getElementById('edit_unitPickerDropdown').classList.add('hidden');
                calculateEditModal('salePrice');
            } else {
                const dropEl = document.getElementById(dropdownIdOrContext);
                if (dropEl) {
                    const wrapper = dropEl.parentElement;
                    const inputEl = wrapper ? wrapper.querySelector('.comp-sizeUnit') : null;
                    if (inputEl) inputEl.value = unitVal;
                    dropEl.classList.add('hidden');
                    const rowItem = dropEl.closest('.comp-row-item');
                    if (rowItem) {
                        const context = rowItem.dataset.context;
                        if (context === 'sim') {
                            calculateSim('salePrice');
                            saveSimDraft();
                        } else {
                            calculateEditModal('salePrice');
                        }
                    }
                }
            }
        }

        window.addEventListener('click', function(e) {
            if (!e.target.closest('#sim_sizeUnit') && !e.target.closest('#sim_unitPickerDropdown')) {
                document.getElementById('sim_unitPickerDropdown')?.classList.add('hidden');
            }
            if (!e.target.closest('#edit_sizeUnit') && !e.target.closest('#edit_unitPickerDropdown')) {
                document.getElementById('edit_unitPickerDropdown')?.classList.add('hidden');
            }
            if (!e.target.closest('.comp-unit-trigger') && !e.target.closest('.unit-picker-dropdown')) {
                document.querySelectorAll('.unit-picker-dropdown').forEach(d => d.classList.add('hidden'));
            }
        });

        