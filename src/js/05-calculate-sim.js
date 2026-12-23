function calculateSim(changedField = 'salePrice') {
            const salePriceEl = document.getElementById('sim_coupangSalePrice');
            if (!salePriceEl) return null;

            let salePrice = parseNum(salePriceEl.value);
            const qty = Math.max(1, parseNum(document.getElementById('sim_qty')?.value) || 1);
            const sizeVal = document.getElementById('sim_sizeVal')?.value;
            const sizeUnit = document.getElementById('sim_sizeUnit')?.value;

            let coupangMarginRate = parseNum(document.getElementById('sim_coupangMarginRate')?.value);
            let coupangSupplyPrice = parseNum(document.getElementById('sim_coupangSupplyPrice')?.value);
            let ourMarginRate = parseNum(document.getElementById('sim_ourMarginRate')?.value);
            let ourPurchaseCost = parseNum(document.getElementById('sim_ourPurchaseCost')?.value);

            if (simCalcMode === 'forward') {
                // 정산 모드: ① 매입가 ➔ ③ 납품가 ➔ ⑤ 판매가 방향으로 계산
                if (changedField === 'ourCost' || changedField === 'ourMarginRate') {
                    const denomOur = 1 - (ourMarginRate / 100);
                    coupangSupplyPrice = denomOur > 0.01 ? Math.round(ourPurchaseCost / denomOur) : ourPurchaseCost;
                    document.getElementById('sim_coupangSupplyPrice').value = formatComma(coupangSupplyPrice);

                    const denomCoupang = 1 - (coupangMarginRate / 100);
                    salePrice = denomCoupang > 0.01 ? Math.round(coupangSupplyPrice / denomCoupang) : coupangSupplyPrice;
                    document.getElementById('sim_coupangSalePrice').value = formatComma(salePrice);
                } else if (changedField === 'supplyPrice') {
                    ourMarginRate = coupangSupplyPrice > 0 ? ((coupangSupplyPrice - ourPurchaseCost) / coupangSupplyPrice) * 100 : 0;
                    document.getElementById('sim_ourMarginRate').value = ourMarginRate.toFixed(1);

                    const denomCoupang = 1 - (coupangMarginRate / 100);
                    salePrice = denomCoupang > 0.01 ? Math.round(coupangSupplyPrice / denomCoupang) : coupangSupplyPrice;
                    document.getElementById('sim_coupangSalePrice').value = formatComma(salePrice);
                } else if (changedField === 'coupangMarginRate') {
                    const denomCoupang = 1 - (coupangMarginRate / 100);
                    salePrice = denomCoupang > 0.01 ? Math.round(coupangSupplyPrice / denomCoupang) : coupangSupplyPrice;
                    document.getElementById('sim_coupangSalePrice').value = formatComma(salePrice);
                } else if (changedField === 'salePrice') {
                    coupangMarginRate = salePrice > 0 ? ((salePrice - coupangSupplyPrice) / salePrice) * 100 : 0;
                    document.getElementById('sim_coupangMarginRate').value = coupangMarginRate.toFixed(1);
                }
            } else {
                // 역산 모드: ⑤ 판매가 ➔ ③ 납품가 ➔ ① 매입가 방향으로 계산
                if (changedField === 'salePrice' || changedField === 'coupangMarginRate') {
                    coupangSupplyPrice = Math.round(salePrice * (1 - coupangMarginRate / 100));
                    document.getElementById('sim_coupangSupplyPrice').value = formatComma(coupangSupplyPrice);
                    ourPurchaseCost = Math.round(coupangSupplyPrice * (1 - ourMarginRate / 100));
                    document.getElementById('sim_ourPurchaseCost').value = formatComma(ourPurchaseCost);
                } else if (changedField === 'supplyPrice') {
                    coupangMarginRate = salePrice > 0 ? ((salePrice - coupangSupplyPrice) / salePrice) * 100 : 0;
                    document.getElementById('sim_coupangMarginRate').value = coupangMarginRate.toFixed(1);
                    ourPurchaseCost = Math.round(coupangSupplyPrice * (1 - ourMarginRate / 100));
                    document.getElementById('sim_ourPurchaseCost').value = formatComma(ourPurchaseCost);
                } else if (changedField === 'ourMarginRate') {
                    ourPurchaseCost = Math.round(coupangSupplyPrice * (1 - ourMarginRate / 100));
                    document.getElementById('sim_ourPurchaseCost').value = formatComma(ourPurchaseCost);
                } else if (changedField === 'ourCost') {
                    ourMarginRate = coupangSupplyPrice > 0 ? ((coupangSupplyPrice - ourPurchaseCost) / coupangSupplyPrice) * 100 : 0;
                    document.getElementById('sim_ourMarginRate').value = ourMarginRate.toFixed(1);
                } else {
                    coupangSupplyPrice = Math.round(salePrice * (1 - coupangMarginRate / 100));
                    document.getElementById('sim_coupangSupplyPrice').value = formatComma(coupangSupplyPrice);
                    ourPurchaseCost = Math.round(coupangSupplyPrice * (1 - ourMarginRate / 100));
                    document.getElementById('sim_ourPurchaseCost').value = formatComma(ourPurchaseCost);
                }
            }

            const coupangMarginAmt = salePrice - coupangSupplyPrice;
            const ourMarginAmt = coupangSupplyPrice - ourPurchaseCost;

            const vatSale = getVatBreakdown(salePrice);
            const vatSupply = getVatBreakdown(coupangSupplyPrice);
            const vatCost = getVatBreakdown(ourPurchaseCost);
            const vatOurMargin = getVatBreakdown(ourMarginAmt);
            const vatCoupangMargin = getVatBreakdown(coupangMarginAmt);

            document.getElementById('sim_vatSub_sale').innerHTML = `VAT 별도: <strong>${formatComma(vatSale.supply)}원</strong>`;
            document.getElementById('sim_vatSub_supply').innerHTML = `VAT 별도: ${formatComma(vatSupply.supply)}원`;
            document.getElementById('sim_vatSub_cost').innerHTML = `VAT 별도: ${formatComma(vatCost.supply)}원`;

            const unitInfo = getUnitPriceAnalysis(salePrice, qty, sizeVal, sizeUnit);
            const vatPerItem = getVatBreakdown(unitInfo.perItemInc);
            document.getElementById('sim_res_perSizeBadge').textContent = unitInfo.unitLabel || `입수량 ${unitInfo.qty}개`;

            document.getElementById('sim_res_ourMarginInc').textContent = `${formatComma(ourMarginAmt)}원`;
            document.getElementById('sim_res_ourMarginExc').textContent = `VAT 별도: ${formatComma(vatOurMargin.supply)}원`;
            document.getElementById('sim_res_coupangMarginInc').textContent = `${formatComma(coupangMarginAmt)}원`;
            document.getElementById('sim_res_coupangMarginExc').textContent = `VAT 별도: ${formatComma(vatCoupangMargin.supply)}원`;
            document.getElementById('sim_res_perItemPrice').textContent = `${formatComma(unitInfo.perItemInc)}원`;
            document.getElementById('sim_res_perItemExc').textContent = `VAT 별도: ${formatComma(vatPerItem.supply)}원`;

            const badge = document.getElementById('sim_profitStatusBadge');
            if (badge) {
                if (ourMarginAmt < 0 || ourPurchaseCost < 0) {
                    badge.textContent = '⚠️ 적자 또는 원가 초과';
                    badge.className = 'text-[11px] font-bold px-3 py-1 rounded-full bg-red-100 text-red-700 border border-red-300';
                } else if (ourMarginRate < 15) {
                    badge.textContent = '저마진 구간 (15% 미만)';
                    badge.className = 'text-[11px] font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300';
                } else {
                    badge.textContent = '양호한 마진 구간';
                    badge.className = 'text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-800 border border-emerald-500/30';
                }
            }

            updateCompetitorRowsComparison('sim_compListContainer', unitInfo.perItemInc);
            saveSimDraft();
showDeskTotals('sim',[ourPurchaseCost,coupangSupplyPrice,salePrice,ourMarginAmt]);

            return {
                salePrice,
                coupangMarginRate: Number(Number(coupangMarginRate).toFixed(1)),
                coupangSupplyPrice,
                ourMarginRate: Number(Number(ourMarginRate).toFixed(1)),
                ourPurchaseCost,
                extraCost: 0,
                coupangMarginAmt,
                ourMarginAmt
            };
        }

        // Accordion Competitors
        function toggleCompAccordion(headerEl) {
            const body = headerEl.nextElementSibling;
            const icon = headerEl.querySelector('.comp-accordion-icon');
            if (body.classList.contains('hidden')) {
                body.classList.remove('hidden');
                icon.classList.add('rotate-180');
            } else {
                body.classList.add('hidden');
                icon.classList.remove('rotate-180');
            }
        }

        function openInputUrl(btnEl) {
            const urlInput = btnEl.parentElement.querySelector('.comp-url');
            const rawUrl = urlInput ? urlInput.value.trim() : '';
            if (!rawUrl) {
                showToast('이동할 판매 페이지 링크(URL)를 먼저 입력해주세요.', 'warning');
                return;
            }
            const target = /^https?:\/\//i.test(rawUrl) ? rawUrl : 'https://' + rawUrl;
            window.open(target, '_blank', 'noopener,noreferrer');
        }

        function updateCompHeader(inputEl) {
            const rowItem = inputEl.closest('.comp-row-item');
            if (!rowItem) return;
            const brandVal = rowItem.querySelector('.comp-brand').value.trim();
            const priceVal = rowItem.querySelector('.comp-price').value.trim();
            rowItem.querySelector('.comp-header-title').textContent = brandVal || '새 참고업체';
            rowItem.querySelector('.comp-header-price').textContent = priceVal || '0';
        }

        function addCompetitorRow(containerId, compData = null, context = 'sim', forceExpand = null) {
            const container = document.getElementById(containerId);
            const rowId = 'comp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);

            // 기존 저장된 참고업체를 불러올 때는 접힘(false), 새로 추가 버튼을 눌렀을 때는 펼침(true)
            const isExpanded = forceExpand !== null ? forceExpand : (compData === null);

            const brand = compData ? compData.brand : '';
            const price = compData ? formatComma(compData.price) : '10,000';
            const qty = compData && compData.qty ? compData.qty : 1;
            const sizeVal = compData && compData.sizeVal ? compData.sizeVal : '';
            const sizeUnit = compData && compData.sizeUnit ? compData.sizeUnit : '매';
            const spec = compData ? compData.spec : '';
            const url = compData ? compData.url : '';

            const triggerFn = context === 'sim' ? "calculateSim('salePrice')" : "calculateEditModal('salePrice')";

            const div = document.createElement('div');
            div.id = rowId;
            div.dataset.context = context;
            // 컴팩트 카드 스타일 및 단위 드롭다운 잘림 방지
            div.className = 'comp-row-item bg-white rounded-xl border border-slate-200 shadow-2xs overflow-visible relative';
            
            div.innerHTML = `
                <div class="flex items-center justify-between px-3.5 py-2.5 cursor-pointer bg-slate-100/90 hover:bg-slate-200/70 transition rounded-t-xl comp-accordion-header" onclick="toggleCompAccordion(this)">
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="w-5 h-5 rounded-md bg-indigo-100 text-indigo-600 flex items-center justify-center text-[10px] shrink-0"><i class="fa-solid fa-store"></i></span>
                        <div class="font-bold text-xs text-slate-800 truncate">
                            <span class="comp-header-title">${escapeHtml(brand) || '새 참고업체'}</span>
                            <span class="text-slate-500 font-semibold ml-1">(<span class="comp-header-price">${price}</span>원)</span>
                        </div>
                        <span class="comp-header-diff-badge ml-1 shrink-0"></span>
                    </div>
                    <div class="flex items-center gap-2.5 shrink-0">
                        <button type="button" onclick="event.stopPropagation(); document.getElementById('${rowId}').remove(); ${triggerFn}" class="text-red-500 hover:text-red-700 p-1 text-xs" title="삭제"><i class="fa-solid fa-trash-can"></i></button>
                        <i class="fa-solid fa-chevron-down text-slate-400 text-xs transition-transform duration-200 comp-accordion-icon ${isExpanded ? 'rotate-180' : ''}"></i>
                    </div>
                </div>
                <div class="comp-accordion-body ${isExpanded ? '' : 'hidden'} p-3.5 space-y-2.5 border-t border-slate-200 bg-white rounded-b-xl">
                    <!-- 1줄: 업체/제품명 + 판매가 -->
                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <div class="sm:col-span-7">
                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">참고업체 제품명</label>
                            <input type="text" placeholder="예: 타사 비교 제품명" value="${escapeHtml(brand)}" oninput="updateCompHeader(this); ${triggerFn}" class="comp-brand w-full px-2.5 py-1.5 text-xs font-bold bg-slate-50 focus:bg-white border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500">
                        </div>
                        <div class="sm:col-span-5">
                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">판매가 (VAT포함)</label>
                            <div class="relative">
                                <input type="text" value="${price}" oninput="handleCurrencyInput(this); updateCompHeader(this); ${triggerFn}" class="comp-price w-full pl-2.5 pr-6 py-1.5 text-xs font-extrabold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 rounded-lg outline-none text-right focus:ring-2 focus:ring-indigo-500">
                                <span class="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-500">원</span>
                            </div>
                        </div>
                    </div>
                    <!-- 2줄: 입수량 + 용량 + 단위 + 구성설명 -->
                    <div class="grid grid-cols-3 sm:grid-cols-12 gap-2">
                        <div class="col-span-1 sm:col-span-2">
                            <label class="block text-[10px] font-bold text-slate-500 mb-0.5">입수량</label>
                            <input type="number" min="1" step="1" value="${qty}" oninput="${triggerFn}" class="comp-qty w-full px-2 py-1.5 text-xs font-bold text-right bg-slate-50 focus:bg-white border border-slate-300 rounded-lg">
                        </div>
                        <div class="col-span-1 sm:col-span-3">
                            <label class="block text-[10px] font-bold text-slate-500 mb-0.5">용량/규격</label>
                            <input type="number" step="any" placeholder="예: 50" value="${sizeVal}" oninput="${triggerFn}" class="comp-sizeVal w-full px-2 py-1.5 text-xs font-bold text-right bg-slate-50 focus:bg-white border border-slate-300 rounded-lg">
                        </div>
                        <div class="col-span-1 sm:col-span-2 relative z-40">
                            <label class="block text-[10px] font-bold text-slate-500 mb-0.5">단위</label>
                            <div class="relative">
                                <div class="comp-unit-trigger relative cursor-pointer" onclick="event.stopPropagation(); toggleUnitPicker('comp-unit-drop-${rowId}')">
                                    <input type="text" value="${escapeHtml(sizeUnit)}" readonly class="comp-sizeUnit w-full px-1.5 py-1.5 text-xs font-bold text-center bg-slate-50 border border-slate-300 rounded-lg cursor-pointer hover:border-blue-500 transition">
                                    <span class="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 text-[10px] pointer-events-none"><i class="fa-solid fa-chevron-down"></i></span>
                                </div>
                                <div id="comp-unit-drop-${rowId}" class="unit-picker-dropdown absolute left-0 top-full mt-1 w-44 bg-white border border-slate-300 rounded-xl shadow-2xl z-[9999] hidden p-2 grid grid-cols-3 gap-1">
                                    <button type="button" onclick="event.stopPropagation(); selectUnit('comp-unit-drop-${rowId}', 'ml')" class="px-2 py-1.5 text-xs font-bold bg-slate-50 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition">ml</button>
                                    <button type="button" onclick="event.stopPropagation(); selectUnit('comp-unit-drop-${rowId}', 'g')" class="px-2 py-1.5 text-xs font-bold bg-slate-50 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition">g</button>
                                    <button type="button" onclick="event.stopPropagation(); selectUnit('comp-unit-drop-${rowId}', 'L')" class="px-2 py-1.5 text-xs font-bold bg-slate-50 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition">L</button>
                                    <button type="button" onclick="event.stopPropagation(); selectUnit('comp-unit-drop-${rowId}', 'kg')" class="px-2 py-1.5 text-xs font-bold bg-slate-50 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition">kg</button>
                                    <button type="button" onclick="event.stopPropagation(); selectUnit('comp-unit-drop-${rowId}', 'oz')" class="px-2 py-1.5 text-xs font-bold bg-slate-50 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition">oz</button>
                                    <button type="button" onclick="event.stopPropagation(); selectUnit('comp-unit-drop-${rowId}', 'cm')" class="px-2 py-1.5 text-xs font-bold bg-slate-50 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition">cm</button>
                                    <button type="button" onclick="event.stopPropagation(); selectUnit('comp-unit-drop-${rowId}', 'mm')" class="px-2 py-1.5 text-xs font-bold bg-slate-50 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition">mm</button>
                                    <button type="button" onclick="event.stopPropagation(); selectUnit('comp-unit-drop-${rowId}', '매')" class="px-2 py-1.5 text-xs font-bold bg-slate-50 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition">매</button>
                                    <button type="button" onclick="event.stopPropagation(); selectUnit('comp-unit-drop-${rowId}', '개')" class="px-2 py-1.5 text-xs font-bold bg-slate-50 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition">개</button>
                                    <button type="button" onclick="event.stopPropagation(); selectUnit('comp-unit-drop-${rowId}', '포')" class="px-2 py-1.5 text-xs font-bold bg-slate-50 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition">포</button>
                                </div>
                            </div>
                        </div>
                        <div class="col-span-3 sm:col-span-5">
                            <label class="block text-[10px] font-bold text-slate-500 mb-0.5">구성 요약</label>
                            <input type="text" placeholder="예: 50매 X 2입" value="${escapeHtml(spec)}" oninput="saveSimDraft()" class="comp-spec w-full px-2.5 py-1.5 text-xs bg-slate-50 focus:bg-white border border-slate-300 rounded-lg">
                        </div>
                    </div>
                    <!-- 3줄: URL 및 단가 요약 -->
                    <div class="flex flex-col gap-1.5 pt-2 border-t border-slate-100">
                        <div class="flex gap-1">
                            <input type="url" placeholder="판매페이지 URL (https://...)" value="${escapeHtml(url)}" oninput="saveSimDraft()" class="comp-url flex-1 px-2.5 py-1 text-xs bg-slate-50 focus:bg-white border border-slate-300 rounded-lg outline-none">
                            <button type="button" onclick="openInputUrl(this)" class="px-2.5 py-1 text-xs bg-slate-100 hover:bg-indigo-50 text-indigo-600 border border-slate-300 rounded-lg font-bold shrink-0" title="새 탭에서 링크 열기">
                                <i class="fa-solid fa-arrow-up-right-from-square"></i>
                            </button>
                        </div>
                        <div class="comp-calc-summary text-[11px] text-right font-medium text-slate-600"></div>
                    </div>
                </div>
            `;
            container.appendChild(div);

            // 새로 추가된 참고업체인 경우 제품명 입력창에 자동 포커스
            if (isExpanded && compData === null) {
                const brandInput = div.querySelector('.comp-brand');
                if (brandInput) setTimeout(() => brandInput.focus(), 50);
            }

            if (context === 'sim') calculateSim('salePrice');
            else calculateEditModal('salePrice');
        }

        