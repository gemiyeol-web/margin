function updateCompetitorRowsComparison(containerId, ourPerItemPrice) {
            const container = document.getElementById(containerId);
            if (!container) return;
            const rows = container.querySelectorAll('.comp-row-item');

            rows.forEach(row => {
                const price = parseNum(row.querySelector('.comp-price')?.value || 0);
                const qty = parseNum(row.querySelector('.comp-qty')?.value || 1);
                const sizeVal = row.querySelector('.comp-sizeVal')?.value || '';
                const sizeUnit = row.querySelector('.comp-sizeUnit')?.value || '';
                const summaryEl = row.querySelector('.comp-calc-summary');
                const headerBadgeEl = row.querySelector('.comp-header-diff-badge');
                if (!summaryEl) return;

                const vatInfo = getVatBreakdown(price);
                const unitAnalysis = getUnitPriceAnalysis(price, qty, sizeVal, sizeUnit);
                const diffPerItem = unitAnalysis.perItemInc - ourPerItemPrice;

                let diffHtml = '';
                let headerBadgeHtml = '';
                if (diffPerItem === 0) {
                    diffHtml = `<span class="text-slate-500 font-bold">(개당 단가 동일)</span>`;
                    headerBadgeHtml = `<span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 font-bold">동일</span>`;
                } else if (diffPerItem > 0) {
                    diffHtml = `<span class="text-emerald-600 font-extrabold">(개당 ${formatComma(diffPerItem)}원 저렴)</span>`;
                    headerBadgeHtml = `<span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold">개당 ${formatComma(diffPerItem)}원 저렴</span>`;
                } else {
                    diffHtml = `<span class="text-rose-600 font-extrabold">(개당 ${formatComma(Math.abs(diffPerItem))}원 비쌈)</span>`;
                    headerBadgeHtml = `<span class="text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-bold">개당 ${formatComma(Math.abs(diffPerItem))}원 비쌈</span>`;
                }

                if (headerBadgeEl) headerBadgeEl.innerHTML = headerBadgeHtml;
                summaryEl.innerHTML = `VAT별도 ${formatComma(vatInfo.supply)}원 · <strong>개당 ${formatComma(unitAnalysis.perItemInc)}원</strong> ${unitAnalysis.unitLabel ? `(${unitAnalysis.unitLabel})` : ''} ${diffHtml}`;
            });
        }

        function collectCompetitorsFromContainer(containerId) {
            const container = document.getElementById(containerId);
            if (!container) return [];
            const rows = container.querySelectorAll('.comp-row-item');
            const list = [];

            rows.forEach((row, idx) => {
                const brand = row.querySelector('.comp-brand')?.value.trim() || '';
                const price = parseNum(row.querySelector('.comp-price')?.value || 0);
                const qty = Math.max(1, parseNum(row.querySelector('.comp-qty')?.value || 1));
                const sizeVal = parseNum(row.querySelector('.comp-sizeVal')?.value || 0);
                const sizeUnit = row.querySelector('.comp-sizeUnit')?.value.trim() || '';
                const spec = row.querySelector('.comp-spec')?.value.trim() || '';
                const url = row.querySelector('.comp-url')?.value.trim() || '';

                if (brand || price > 0 || spec || url) {
                    list.push({
                        id: 'comp-' + Date.now() + '-' + idx,
                        brand: brand || `참고업체 ${idx + 1}`,
                        price,
                        qty,
                        sizeVal: sizeVal || '',
                        sizeUnit,
                        spec,
                        url
                    });
                }
            });
            return list;
        }

        function saveNewProductFromSim() {
            const nameInput = document.getElementById('sim_name');
            const name = nameInput ? nameInput.value.trim() : '';
            if (!name) { showToast('분석할 제품명을 입력해주세요.', 'error'); return; }

            const calc = calculateSim('salePrice');
            if (!calc) return;

            const newProd = {
                id: 'prod-' + Date.now(),
                name,
                category: document.getElementById('sim_category')?.value || '미분류',
                qty: Math.max(1, parseNum(document.getElementById('sim_qty')?.value) || 1),
                sizeVal: parseNum(document.getElementById('sim_sizeVal')?.value) || '',
                sizeUnit: document.getElementById('sim_sizeUnit')?.value.trim() || '',
                composition: document.getElementById('sim_composition')?.value.trim() || '',
                coupangSalePrice: calc.salePrice,
                coupangMarginRate: calc.coupangMarginRate,
                coupangSupplyPrice: calc.coupangSupplyPrice,
                ourMarginRate: calc.ourMarginRate,
                ourPurchaseCost: calc.ourPurchaseCost,
                extraCost: 0,
                coupangMarginAmt: calc.coupangMarginAmt,
                ourMarginAmt: calc.ourMarginAmt,
                memo: document.getElementById('sim_memo')?.value.trim() || '',
                reviewDate: document.getElementById('sim_reviewDate')?.value || new Date().toISOString().slice(0, 10),
                competitors: collectCompetitorsFromContainer('sim_compListContainer'),
                createdAt: Date.now()
            };

            products.unshift(newProd);
            saveProductsToStorage();
            sessionStorage.removeItem(STORAGE_KEY_SIM_DRAFT);
            updateNavCount();
            resetSimForm(true);
            switchMainTab('list');
            showToast(`'${name}' 제품이 리스트에 등록되었습니다.`, 'success');
        }

        function resetSimForm(clearDraft = false) {
            if (clearDraft) {
                sessionStorage.removeItem(STORAGE_KEY_SIM_DRAFT);
            }
            const catSelect = document.getElementById('sim_category');
            if (catSelect && categories.some(c => c.name === '주방/베이킹')) {
                catSelect.value = '주방/베이킹';
            }
            document.getElementById('sim_name').value = '에어프라이어 종이호일';
            document.getElementById('sim_qty').value = '1';
            document.getElementById('sim_sizeVal').value = '50';
            document.getElementById('sim_sizeUnit').value = '매';
            document.getElementById('sim_composition').value = '50매 X 2입';
            document.getElementById('sim_coupangSalePrice').value = '10,000';
            document.getElementById('sim_coupangMarginRate').value = '40';
            document.getElementById('sim_ourMarginRate').value = '25';
            document.getElementById('sim_memo').value = '';
            document.getElementById('sim_reviewDate').value = new Date().toISOString().slice(0, 10);

            document.getElementById('sim_compListContainer').innerHTML = '';
            calculateSim('salePrice');
        }

        function updateNavCount() {
            document.getElementById('navProductCountBadge').textContent = products.length;
            renderCategoryFilterPills();
        }

        function toggleCompetitorAccordion(prodId) {
            if (expandedCompProductIds.has(prodId)) expandedCompProductIds.delete(prodId);
            else expandedCompProductIds.add(prodId);
            renderProductList();
        }

        function sortProductList(col) {
            if (currentSort.col === col) {
                currentSort.dir = currentSort.dir === 'asc' ? 'desc' : 'asc';
            } else {
                currentSort.col = col;
                currentSort.dir = col.includes('Rate') || col === 'createdAt' || col === 'compCount' ? 'desc' : 'asc';
            }
            renderProductList();
        }

        function renderProductList() {
            updateNavCount();
            if (document.getElementById('tabSection_list').classList.contains('hidden')) return;
            const tbody = document.getElementById('productTableBody');
            const query = (document.getElementById('listSearchInput')?.value || '').trim().toLowerCase();

            let filtered = products.filter(p => {
                const catMatch = activeCategoryFilter === '전체' || (p.category || '미분류') === activeCategoryFilter;
                if (!catMatch) return false;
                if (!query) return true;
                return p.name.toLowerCase().includes(query) || (p.composition || '').toLowerCase().includes(query) || (p.memo || '').toLowerCase().includes(query);
            });

showDeskTotals('list',[filtered.length+'종',filtered.length?(filtered.reduce((sum,p)=>sum+Number(p.ourMarginRate||0),0)/filtered.length).toFixed(1)+'%':'—',filtered.filter(p=>p.ourMarginRate<15).length+'종',filtered.filter(p=>p.competitors?.length).length+'종']);
            filtered.sort((a, b) => {
                let valA, valB;
                switch (currentSort.col) {
                    case 'category': valA = a.category || ''; valB = b.category || ''; break;
                    case 'reviewDate': valA = a.reviewDate || ''; valB = b.reviewDate || ''; break;
                    case 'name': valA = a.name.toLowerCase(); valB = b.name.toLowerCase(); break;
                    case 'ourPurchaseCost': valA = a.ourPurchaseCost; valB = b.ourPurchaseCost; break;
                    case 'ourMarginRate': valA = a.ourMarginRate; valB = b.ourMarginRate; break;
                    case 'coupangSupplyPrice': valA = a.coupangSupplyPrice; valB = b.coupangSupplyPrice; break;
                    case 'coupangMarginRate': valA = a.coupangMarginRate; valB = b.coupangMarginRate; break;
                    case 'coupangSalePrice': valA = a.coupangSalePrice; valB = b.coupangSalePrice; break;
                    case 'unitPrice': valA = a.coupangSalePrice / Math.max(1, a.qty || 1); valB = b.coupangSalePrice / Math.max(1, b.qty || 1); break;
                    case 'compCount': valA = (a.competitors || []).length; valB = (b.competitors || []).length; break;
                    case 'competitiveness': valA = getPriceCompetitivenessInfo(a).diffPercent; valB = getPriceCompetitivenessInfo(b).diffPercent; break;
                    default: valA = a.createdAt; valB = b.createdAt; break;
                }
                if (valA < valB) return currentSort.dir === 'asc' ? -1 : 1;
                if (valA > valB) return currentSort.dir === 'asc' ? 1 : -1;
                return 0;
            });

            document.querySelectorAll('.sort-icon').forEach(icon => {
                icon.className = 'fa-solid text-[10px] sort-icon ml-1 transition-colors';
                if (icon.dataset.col === currentSort.col) {
                    icon.classList.add(currentSort.dir === 'asc' ? 'fa-sort-up' : 'fa-sort-down', 'text-blue-600');
                } else {
                    icon.classList.add('fa-sort', 'text-slate-400');
                }
            });

            if (filtered.length === 0) {
                deskRows.clear(tbody);
                tbody.innerHTML = `<tr><td colspan="13" class="py-12 text-center text-slate-400"><i class="fa-solid fa-box-open text-2xl mb-2 block"></i>조건에 맞는 등록 제품이 없습니다.</td></tr>`;
                updateSelectedCountUI();
                return;
            }

            deskRows.render(tbody,filtered,prod => {
                const isChecked = selectedProductIds.has(prod.id) ? 'checked' : '';
                const isExpanded = expandedCompProductIds.has(prod.id);
                const vatCost = getVatBreakdown(prod.ourPurchaseCost);
                const vatOurMargin = getVatBreakdown(prod.ourMarginAmt);
                const vatSupply = getVatBreakdown(prod.coupangSupplyPrice);
                const vatCoupangMargin = getVatBreakdown(prod.coupangMarginAmt);
                const vatSale = getVatBreakdown(prod.coupangSalePrice);
                const unitInfo = getUnitPriceAnalysis(prod.coupangSalePrice, prod.qty, prod.sizeVal, prod.sizeUnit);
                const compBadgeInfo = getPriceCompetitivenessInfo(prod);
                const comps = prod.competitors || [];
                const reviewDateStr = prod.reviewDate || new Date(prod.createdAt).toISOString().slice(0, 10);

                const compToggleBtn = comps.length > 0
                    ? `<button onclick="toggleCompetitorAccordion('${prod.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition inline-flex items-center gap-1 ${isExpanded ? 'bg-indigo-600 text-white' : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200'}"><span>참고업체 ${comps.length}곳</span><i class="fa-solid fa-chevron-${isExpanded ? 'up' : 'down'} text-[9px]"></i></button>`
                    : `<span class="text-[11px] text-slate-400">없음</span>`;

                // UX 개선 2: 미니 바 그래프 시각화가 포함된 아코디언 비교 카드
                const maxPerItem = comps.length > 0 ? Math.max(unitInfo.perItemInc, ...comps.map(c => Math.round((c.price || 0) / Math.max(1, c.qty || 1)))) : unitInfo.perItemInc;

                const accordionRowHtml = (comps.length > 0 && isExpanded) ? `
                    <tr class="bg-slate-50 border-b border-slate-200">
                        <td colspan="3" class="py-3 px-4 text-right align-top">
                            <span class="text-[11px] font-extrabold text-indigo-700 block"><i class="fa-solid fa-scale-balanced"></i> 참고 업체 비교</span>
                            <span class="text-[10px] text-slate-400">당사 개당 ${formatComma(unitInfo.perItemInc)}원 기준</span>
                        </td>
                        <td colspan="10" class="py-3 px-4">
                            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                ${comps.map((c, cIdx) => {
                                    const cUnit = getUnitPriceAnalysis(c.price, c.qty, c.sizeVal, c.sizeUnit);
                                    const diffPerItem = cUnit.perItemInc - unitInfo.perItemInc;
                                    const ourBarPct = maxPerItem > 0 ? Math.max(12, Math.round((unitInfo.perItemInc / maxPerItem) * 100)) : 50;
                                    const compBarPct = maxPerItem > 0 ? Math.max(12, Math.round((cUnit.perItemInc / maxPerItem) * 100)) : 50;
                                    const diffBadge = diffPerItem === 0 ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">개당 단가 동일</span>` : (diffPerItem > 0 ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">개당 ${formatComma(diffPerItem)}원 저렴</span>` : `<span class="text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">개당 ${formatComma(Math.abs(diffPerItem))}원 비쌈</span>`);
                                    const safeUrl = c.url ? (/^https?:\/\//i.test(c.url) ? c.url : 'https://' + c.url) : '';
                                    return `
                                        <div class="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between gap-1.5">
                                            <div class="flex items-center justify-between gap-2">
                                                <span class="font-extrabold text-slate-800 text-xs truncate"><span class="text-indigo-600 mr-1">${cIdx + 1}.</span>${escapeHtml(c.brand)}</span>
                                                ${safeUrl ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="text-[10px] font-bold text-indigo-600 hover:underline shrink-0">링크 <i class="fa-solid fa-arrow-up-right-from-square text-[8px]"></i></a>` : ''}
                                            </div>
                                            <div class="text-[11px] text-slate-600">
                                                판매가 <strong>${formatComma(c.price)}원</strong> · <strong class="text-indigo-700">개당 ${formatComma(cUnit.perItemInc)}원</strong>
                                            </div>
                                            <!-- 미니 단가 비교 바 차트 -->
                                            <div class="space-y-1 py-1">
                                                <div class="flex items-center gap-1.5 text-[10px]">
                                                    <span class="w-9 text-blue-700 font-bold shrink-0">잘넷</span>
                                                    <div class="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden">
                                                        <div class="bg-blue-600 h-full rounded-full" style="width: ${ourBarPct}%"></div>
                                                    </div>
                                                    <span class="w-14 text-right font-bold text-slate-700">${formatComma(unitInfo.perItemInc)}원</span>
                                                </div>
                                                <div class="flex items-center gap-1.5 text-[10px]">
                                                    <span class="w-9 text-slate-500 font-semibold shrink-0">참고사</span>
                                                    <div class="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden">
                                                        <div class="${diffPerItem >= 0 ? 'bg-slate-400' : 'bg-rose-500'} h-full rounded-full" style="width: ${compBarPct}%"></div>
                                                    </div>
                                                    <span class="w-14 text-right font-semibold text-slate-500">${formatComma(cUnit.perItemInc)}원</span>
                                                </div>
                                            </div>
                                            <div class="flex items-center justify-between pt-1 border-t border-slate-100">
                                                <span class="text-[10px] text-slate-500 truncate">${escapeHtml(cUnit.specSummary)}</span>
                                                ${diffBadge}
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </td>
                    </tr>
                ` : '';

                return `
                    <tr class="bg-white hover:bg-slate-50 transition whitespace-nowrap align-middle group">
                        <td class="py-3 px-3 text-center sticky left-0 z-10 bg-white group-hover:bg-slate-50"><input type="checkbox" ${isChecked} onchange="toggleSelectProduct('${prod.id}', this.checked)" class="w-4 h-4 rounded accent-blue-600 cursor-pointer"></td>
                        <td class="py-3 px-3">${renderCategoryBadgeHtml(prod.category)}</td>
                        <td class="py-3 px-3 text-slate-600 font-semibold text-xs">${escapeHtml(reviewDateStr)}</td>
                        <td class="py-3 px-3 max-w-[260px] sticky left-10 z-10 bg-white group-hover:bg-slate-50 sticky-col-shadow">
                            <button type="button" onclick="openProductDetailModal('${prod.id}')" class="text-left group/btn focus:outline-none block w-full">
                                <div class="flex items-center gap-1.5">
                                    <span class="font-extrabold text-slate-900 group-hover/btn:text-blue-600 group-hover/btn:underline text-xs sm:text-sm truncate transition">${escapeHtml(prod.name)}</span>
                                    ${prod.memo ? `<span class="px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 text-[10px] font-bold"><i class="fa-regular fa-note-sticky"></i>메모</span>` : ''}
                                </div>
                                <div class="text-[11px] text-slate-500 truncate mt-1">${escapeHtml(unitInfo.specSummary)}${prod.composition ? ` · ${escapeHtml(prod.composition)}` : ''}</div>
                            </button>
                        </td>
                        <td class="py-3 px-3 text-center">${compBadgeInfo.badgeHtml}</td>
                        <td class="py-3 px-3 text-right bg-blue-50/20 border-l border-slate-100">
                            <div class="font-extrabold text-slate-900 text-xs sm:text-sm">${formatComma(prod.ourPurchaseCost)}원</div>
                            <div class="text-[11px] text-slate-500 vat-sub-info">별도 ${formatComma(vatCost.supply)}원</div>
                        </td>
                        <td class="py-3 px-3 text-right bg-blue-50/20 border-r border-slate-100">
                            <div class="font-extrabold text-blue-700 text-xs sm:text-sm">${prod.ourMarginRate}% <span class="text-slate-800 font-bold text-xs">(${formatComma(prod.ourMarginAmt)}원)</span></div>
                            <div class="text-[11px] text-slate-500 vat-sub-info">별도 ${formatComma(vatOurMargin.supply)}원</div>
                        </td>
                        <td class="py-3 px-3 text-right bg-amber-50/20">
                            <div class="font-extrabold text-slate-900 text-xs sm:text-sm">${formatComma(prod.coupangSupplyPrice)}원</div>
                            <div class="text-[11px] text-slate-500 vat-sub-info">별도 ${formatComma(vatSupply.supply)}원</div>
                        </td>
                        <td class="py-3 px-3 text-right bg-amber-50/20">
                            <div class="font-extrabold text-amber-800 text-xs sm:text-sm">${prod.coupangMarginRate}% <span class="text-slate-800 font-bold text-xs">(${formatComma(prod.coupangMarginAmt)}원)</span></div>
                            <div class="text-[11px] text-slate-500 vat-sub-info">별도 ${formatComma(vatCoupangMargin.supply)}원</div>
                        </td>
                        <td class="py-3 px-3 text-right bg-amber-50/20 border-r border-slate-100">
                            <div class="font-extrabold text-slate-900 text-xs sm:text-sm">${formatComma(prod.coupangSalePrice)}원</div>
                            <div class="text-[11px] text-slate-500 vat-sub-info">별도 ${formatComma(vatSale.supply)}원</div>
                        </td>
                        <td class="py-3 px-3 text-right bg-indigo-50/20">
                            <div class="font-extrabold text-indigo-950 text-xs sm:text-sm">${formatComma(unitInfo.perItemInc)}원/개</div>
                            <div class="text-[11px] text-slate-500 vat-sub-info">별도 ${formatComma(unitInfo.perItemExc)}원${unitInfo.unitLabel ? ` · <span class="text-indigo-700 font-semibold">${unitInfo.unitLabel}</span>` : ''}</div>
                        </td>
                        <td class="py-3 px-3 text-center">${compToggleBtn}</td>
                        <td class="py-3 px-3 text-center">
                            <div class="inline-flex items-center gap-1">
                                <button onclick="openEditProductModal('${prod.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-blue-600 hover:bg-blue-700 text-white transition">수정</button>
                                <button onclick="duplicateProduct('${prod.id}')" class="px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition">복제</button>
                                <button onclick="deleteProduct('${prod.id}')" class="px-2 py-1 rounded-lg text-[11px] font-bold bg-red-50 hover:bg-red-100 text-red-600 transition">삭제</button>
                            </div>
                        </td>
                    </tr>
                    ${accordionRowHtml}
                `;
            },66);
            updateSelectedCountUI();
        }

        