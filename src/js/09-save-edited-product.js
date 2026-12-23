function saveEditedProduct() {
            const id = document.getElementById('edit_id').value;
            const name = document.getElementById('edit_name').value.trim();
            if (!name) { showToast('제품명을 입력해주세요.', 'error'); return; }

            const idx = products.findIndex(p => p.id === id);
            if (idx === -1) return;

            const calc = calculateEditModal('salePrice');
            products[idx] = {
                ...products[idx],
                name,
                category: document.getElementById('edit_category').value || '미분류',
                qty: Math.max(1, parseNum(document.getElementById('edit_qty').value) || 1),
                sizeVal: parseNum(document.getElementById('edit_sizeVal').value) || '',
                sizeUnit: document.getElementById('edit_sizeUnit').value.trim(),
                composition: document.getElementById('edit_composition').value.trim(),
                coupangSalePrice: calc.salePrice,
                coupangMarginRate: calc.coupangMarginRate,
                coupangSupplyPrice: calc.coupangSupplyPrice,
                ourMarginRate: calc.ourMarginRate,
                ourPurchaseCost: calc.ourPurchaseCost,
                coupangMarginAmt: calc.coupangMarginAmt,
                ourMarginAmt: calc.ourMarginAmt,
                memo: document.getElementById('edit_memo').value.trim(),
                reviewDate: document.getElementById('edit_reviewDate').value,
                competitors: collectCompetitorsFromContainer('edit_compListContainer')
            };

            saveProductsToStorage();
            closeEditProductModal();
            renderProductList();
            showToast(`'${name}' 제품 정보가 수정되었습니다.`, 'success');
        }

        function duplicateProduct(id) {
            const orig = products.find(p => p.id === id);
            if (!orig) return;
            const copy = JSON.parse(JSON.stringify(orig));
            copy.id = 'prod-' + Date.now();
            copy.name = `${orig.name} (복사본)`;
            copy.createdAt = Date.now();
            copy.reviewDate = new Date().toISOString().slice(0, 10);
            products.unshift(copy);
            saveProductsToStorage();
            renderProductList();
            showToast('복제되었습니다.', 'success');
        }

        function deleteProduct(id) {
            const prod = products.find(p => p.id === id);
            if (!prod) return;
            openConfirmModal('제품 삭제', `'${prod.name}' 항목을 삭제하시겠습니까?`, () => {
                products = products.filter(p => p.id !== id);
                selectedProductIds.delete(id);
                expandedCompProductIds.delete(id);
                saveProductsToStorage();
                renderProductList();
                showToast('삭제되었습니다.', 'info');
            });
        }

        function toggleSelectProduct(id, checked) {
            if (checked) selectedProductIds.add(id);
            else selectedProductIds.delete(id);
            updateSelectedCountUI();
        }

        function toggleSelectAll(checkboxEl) {
            products.forEach(p => {
                if (checkboxEl.checked) selectedProductIds.add(p.id);
                else selectedProductIds.delete(p.id);
            });
            renderProductList();
        }

        function updateSelectedCountUI() {
            document.getElementById('selectedCountLabel').textContent = `선택: ${selectedProductIds.size}건`;
        }

        function deleteSelectedProducts() {
            if (selectedProductIds.size === 0) { showToast('삭제할 제품을 먼저 선택해주세요.', 'warning'); return; }
            openConfirmModal('선택 제품 일괄 삭제', `선택한 ${selectedProductIds.size}개의 제품을 삭제하시겠습니까?`, () => {
                products = products.filter(p => !selectedProductIds.has(p.id));
                selectedProductIds.clear();
                saveProductsToStorage();
                renderProductList();
                showToast('삭제되었습니다.', 'info');
            });
        }

        function exportSelectedToExcelWithFormulas() {
            let targetList = products.filter(p => selectedProductIds.has(p.id));
            if (targetList.length === 0) {
                targetList = products.filter(p => activeCategoryFilter === '전체' || (p.category || '미분류') === activeCategoryFilter);
            }
            if (targetList.length === 0) { showToast('다운로드할 데이터가 없습니다.', 'warning'); return; }

            const headers = [
                '카테고리', '개발검토일', '제품명', '입수량', '사이즈/용량', '단위', '상세구성', '가격경쟁력',
                '잘넷매입가(VAT포함)', '잘넷매입가(VAT별도)',
                '잘넷마진액(VAT포함)', '잘넷마진액(VAT별도)', '잘넷마진율(%)',
                '쿠팡납품가(VAT포함)', '쿠팡납품가(VAT별도)',
                '쿠팡마진액(VAT포함)', '쿠팡마진액(VAT별도)', '쿠팡마진율(%)',
                '쿠팡판매가(VAT포함)', '쿠팡판매가(VAT별도)',
                '개당판매가(VAT포함)', '개당판매가(VAT별도)',
                '특이사항 및 이력 메모', '참고업체 상세비교'
            ];
            const ws = XLSX.utils.aoa_to_sheet([headers]);

            targetList.forEach((p, idx) => {
                const r = idx + 2;
                const qty = Math.max(1, Number(p.qty) || 1);
                const compInfo = getPriceCompetitivenessInfo(p);
                const compSummary = (p.competitors || []).map((c, i) => {
                    const cPerItem = Math.round((c.price || 0) / Math.max(1, c.qty || 1));
                    return `[${i + 1}. ${c.brand}] 판매가:${formatComma(c.price)}원(개당 ${formatComma(cPerItem)}원, 입수 ${c.qty || 1}개/${c.sizeVal || ''}${c.sizeUnit || ''})`;
                }).join(' | ');

                XLSX.utils.sheet_add_aoa(ws, [[
                    p.category || '미분류',
                    p.reviewDate || new Date(p.createdAt).toISOString().slice(0, 10),
                    p.name,
                    qty,
                    p.sizeVal !== '' ? Number(p.sizeVal) : '',
                    p.sizeUnit || '',
                    p.composition || '',
                    compInfo.label,
                    Number(p.ourPurchaseCost) || 0,
                    null,
                    null,
                    null,
                    null,
                    Number(p.coupangSupplyPrice) || 0,
                    null,
                    null,
                    null,
                    null,
                    Number(p.coupangSalePrice) || 0,
                    null,
                    null,
                    null,
                    p.memo || '',
                    compSummary
                ]], { origin: `A${r}` });

                // 엑셀 수식(Formulas) 자동 계산 연동: 매입가(I열), 납품가(N열), 판매가(S열)를 수정하면 마진율과 마진액이 자동 계산됨
                ws[`J${r}`] = { t: 'n', f: `ROUND(I${r}/1.1, 0)`, z: '#,##0' };
                ws[`K${r}`] = { t: 'n', f: `N${r}-I${r}`, z: '#,##0' };
                ws[`L${r}`] = { t: 'n', f: `ROUND(K${r}/1.1, 0)`, z: '#,##0' };
                ws[`M${r}`] = { t: 'n', f: `IF(N${r}>0, (N${r}-I${r})/N${r}, 0)`, z: '0.0%' };

                ws[`O${r}`] = { t: 'n', f: `ROUND(N${r}/1.1, 0)`, z: '#,##0' };
                ws[`P${r}`] = { t: 'n', f: `S${r}-N${r}`, z: '#,##0' };
                ws[`Q${r}`] = { t: 'n', f: `ROUND(P${r}/1.1, 0)`, z: '#,##0' };
                ws[`R${r}`] = { t: 'n', f: `IF(S${r}>0, (S${r}-N${r})/S${r}, 0)`, z: '0.0%' };

                ws[`T${r}`] = { t: 'n', f: `ROUND(S${r}/1.1, 0)`, z: '#,##0' };
                ws[`U${r}`] = { t: 'n', f: `IF(D${r}>0, ROUND(S${r}/D${r}, 0), S${r})`, z: '#,##0' };
                ws[`V${r}`] = { t: 'n', f: `ROUND(U${r}/1.1, 0)`, z: '#,##0' };

                ws[`I${r}`].z = '#,##0';
                ws[`N${r}`].z = '#,##0';
                ws[`S${r}`].z = '#,##0';
            });

            ws['!cols'] = [
                { wch: 13 }, { wch: 12 }, { wch: 28 }, { wch: 8 }, { wch: 11 }, { wch: 8 }, { wch: 18 }, { wch: 16 },
                { wch: 18 }, { wch: 18 },
                { wch: 18 }, { wch: 18 }, { wch: 14 },
                { wch: 18 }, { wch: 18 },
                { wch: 18 }, { wch: 18 }, { wch: 14 },
                { wch: 18 }, { wch: 18 },
                { wch: 18 }, { wch: 18 },
                { wch: 30 }, { wch: 50 }
            ];

            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, '잘넷_쿠팡원가마진분석');
            XLSX.writeFile(wb, `잘넷_쿠팡원가마진분석_${new Date().toISOString().slice(0, 10)}.xlsx`);
            showToast(`총 ${targetList.length}건의 제품이 자동 계산 수식과 함께 엑셀(.xlsx)로 다운로드되었습니다.`, 'success');
        }

        function loadAllStorage() {
            try {
                const rawCats = localStorage.getItem(STORAGE_KEY_CATEGORIES);
                categories = rawCats ? normalizeCategoriesArray(JSON.parse(rawCats)) : JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
            } catch (e) { categories = JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)); }

            try {
                const rawProds = localStorage.getItem(STORAGE_KEY_PRODUCTS);
                if (rawProds) {
                    const parsed = JSON.parse(rawProds);
                    if (Array.isArray(parsed) && parsed.length > 0) { products = parsed; return; }
                }
            } catch (e) {}
            products = JSON.parse(JSON.stringify(DEFAULT_SAMPLE_PRODUCTS));
            saveProductsToStorage();
            saveCategoriesToStorage();
        }

        function saveProductsToStorage() { localStorage.setItem(STORAGE_KEY_PRODUCTS, JSON.stringify(products)); }
        function saveCategoriesToStorage() { localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(categories)); }

        function resetSampleData() {
            openConfirmModal('초기 샘플 데이터 복원', '초기 샘플 데이터로 복원하시겠습니까?', () => {
                categories = JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
                products = JSON.parse(JSON.stringify(DEFAULT_SAMPLE_PRODUCTS));
                saveCategoriesToStorage();
                saveProductsToStorage();
                populateCategoryDropdowns();
                resetSimForm();
                renderProductList();
                showToast('초기화되었습니다.', 'success');
            });
        }

        function exportJSON() {
            const blob = new Blob([JSON.stringify({ categories, products }, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `backup_${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
        }

        function importJSON(event) {
            const file = event.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const data = JSON.parse(e.target.result);
                    if (data && Array.isArray(data.products)) {
                        products = data.products;
                        if (Array.isArray(data.categories)) categories = normalizeCategoriesArray(data.categories);
                        saveCategoriesToStorage();
                        saveProductsToStorage();
                        populateCategoryDropdowns();
                        renderProductList();
                        showToast('불러오기 완료', 'success');
                    }
                } catch (err) { showToast('오류 발생', 'error'); }
            };
            reader.readAsText(file);
        }

        