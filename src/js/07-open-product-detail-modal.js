function openProductDetailModal(prodId) {
            const prod = products.find(p => p.id === prodId);
            if (!prod) return;

            detailOriginalProductSnapshot = JSON.parse(JSON.stringify(prod));
            document.getElementById('detail_activeProdId').value = prod.id;

            const unitInfo = getUnitPriceAnalysis(prod.coupangSalePrice, prod.qty, prod.sizeVal, prod.sizeUnit);
            const compInfo = getPriceCompetitivenessInfo(prod);

            document.getElementById('detail_categoryBadge').innerHTML = renderCategoryBadgeHtml(prod.category);
            document.getElementById('detail_productName').textContent = prod.name;
            document.getElementById('detail_compBadge').innerHTML = compInfo.badgeHtml;

            document.getElementById('detail_editBtn').onclick = () => {
                closeProductDetailModal();
                openEditProductModal(prod.id);
            };

            document.getElementById('detail_saveBtn').classList.add('hidden');
            document.getElementById('detail_specText').textContent = `${unitInfo.specSummary}${prod.composition ? ` · ${prod.composition}` : ''}`;

            document.getElementById('detail_input_ourCost').value = formatComma(prod.ourPurchaseCost);
            document.getElementById('detail_input_ourMarginRate').value = prod.ourMarginRate;
            document.getElementById('detail_input_supplyPrice').value = formatComma(prod.coupangSupplyPrice);
            document.getElementById('detail_input_coupangMarginRate').value = prod.coupangMarginRate;
            document.getElementById('detail_input_salePrice').value = formatComma(prod.coupangSalePrice);

            updateDetailModalDisplayValues(prod);

            document.getElementById('detail_memoBox').textContent = prod.memo && prod.memo.trim() ? prod.memo : '등록된 특이사항 및 이력 메모가 없습니다.';

            const comps = prod.competitors || [];
            document.getElementById('detail_compSummaryTxt').textContent = `총 ${comps.length}곳 · 참고업체 평균 개당 단가: ${formatComma(compInfo.avgCompPerItem)}원`;
            renderDetailCompetitorTable(comps, unitInfo);

            const modal = document.getElementById('productDetailModal');
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        }

        window.sortDetailCompTable = function(col) {
            if (currentCompSort.col === col) currentCompSort.dir = currentCompSort.dir === 'asc' ? 'desc' : 'asc';
            else { currentCompSort.col = col; currentCompSort.dir = col === 'brand' ? 'asc' : 'desc'; }
            const prodId = document.getElementById('detail_activeProdId')?.value;
            const prod = products.find(p => p.id === prodId);
            if (prod) renderDetailCompetitorTable(prod.competitors || [], getUnitPriceAnalysis(prod.coupangSalePrice, prod.qty, prod.sizeVal, prod.sizeUnit));
        };

        function renderDetailCompetitorTable(comps, unitInfo) {
            const compContainer = document.getElementById('detail_compListContainer');
            if (!compContainer) return;

            let sortedComps = [...comps];
            sortedComps.sort((a, b) => {
                let valA, valB;
                switch (currentCompSort.col) {
                    case 'brand': valA = (a.brand || '').toLowerCase(); valB = (b.brand || '').toLowerCase(); break;
                    case 'price': valA = a.price || 0; valB = b.price || 0; break;
                    case 'unitPrice': valA = (a.price || 0) / Math.max(1, a.qty || 1); valB = (b.price || 0) / Math.max(1, b.qty || 1); break;
                    case 'diff': valA = ((a.price || 0) / Math.max(1, a.qty || 1)) - unitInfo.perItemInc; valB = ((b.price || 0) / Math.max(1, b.qty || 1)) - unitInfo.perItemInc; break;
                    default: valA = a.price || 0; valB = b.price || 0; break;
                }
                return currentCompSort.dir === 'asc' ? (valA < valB ? -1 : 1) : (valA > valB ? -1 : 1);
            });

            const thClass = "py-2.5 px-3.5 cursor-pointer hover:bg-slate-200 transition group select-none";
            const iconHtml = (col) => currentCompSort.col === col ? `<i class="fa-solid ${currentCompSort.dir === 'asc' ? 'fa-sort-up' : 'fa-sort-down'} text-[10px] text-blue-600 ml-1"></i>` : `<i class="fa-solid fa-sort text-[10px] text-slate-400 ml-1"></i>`;

            const maxPerItem = sortedComps.length > 0 ? Math.max(unitInfo.perItemInc, ...sortedComps.map(c => Math.round((c.price || 0) / Math.max(1, c.qty || 1)))) : unitInfo.perItemInc;

            compContainer.innerHTML = `
                <table class="w-full text-left border-collapse text-xs whitespace-nowrap min-w-[1100px]">
                    <thead>
                        <tr class="bg-slate-100 text-slate-700 border-b border-slate-200 font-extrabold">
                            <th class="py-2.5 px-3.5 text-center w-12">순번</th>
                            <th class="${thClass}" onclick="sortDetailCompTable('brand')">제품명 ${iconHtml('brand')}</th>
                            <th class="py-2.5 px-3.5">입수량</th>
                            <th class="py-2.5 px-3.5">사이즈/단위</th>
                            <th class="py-2.5 px-3.5">상세 구성 설명</th>
                            <th class="${thClass} text-right" onclick="sortDetailCompTable('price')">판매가 ${iconHtml('price')}</th>
                            <th class="${thClass} text-right" onclick="sortDetailCompTable('unitPrice')">개당 판매가 ${iconHtml('unitPrice')}</th>
                            <th class="${thClass} text-center" onclick="sortDetailCompTable('diff')">단가 비교 및 그래프 ${iconHtml('diff')}</th>
                            <th class="py-2.5 px-3.5 text-center">판매페이지</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-200">
                        ${sortedComps.map((c, idx) => {
                            const cVat = getVatBreakdown(c.price);
                            const cUnit = getUnitPriceAnalysis(c.price, c.qty, c.sizeVal, c.sizeUnit);
                            const diffPerItem = cUnit.perItemInc - unitInfo.perItemInc;
                            const ourBarPct = maxPerItem > 0 ? Math.max(12, Math.round((unitInfo.perItemInc / maxPerItem) * 100)) : 50;
                            const compBarPct = maxPerItem > 0 ? Math.max(12, Math.round((cUnit.perItemInc / maxPerItem) * 100)) : 50;
                            const diffBadge = diffPerItem === 0 ? `<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[11px]">개당 단가 동일</span>` : (diffPerItem > 0 ? `<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-extrabold text-[11px] border border-emerald-200">개당 ${formatComma(diffPerItem)}원 저렴</span>` : `<span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-extrabold text-[11px] border border-rose-200">개당 ${formatComma(Math.abs(diffPerItem))}원 비쌈</span>`);
                            const safeUrl = c.url ? (/^https?:\/\//i.test(c.url) ? c.url : 'https://' + c.url) : '';
                            return `
                                <tr class="hover:bg-slate-50 align-middle">
                                    <td class="py-2.5 px-3.5 text-center font-extrabold text-slate-600">${idx + 1}</td>
                                    <td class="py-2.5 px-3.5 font-extrabold text-slate-900">${escapeHtml(c.brand)}</td>
                                    <td class="py-2.5 px-3.5 font-bold text-blue-700">${cUnit.qty}개</td>
                                    <td class="py-2.5 px-3.5 text-slate-700">${c.sizeVal ? `${escapeHtml(c.sizeVal)}${escapeHtml(c.sizeUnit || '')}` : '-'}</td>
                                    <td class="py-2.5 px-3.5 text-slate-600">${escapeHtml(c.spec || '-')}</td>
                                    <td class="py-2.5 px-3.5 text-right"><span class="font-extrabold text-slate-900">${formatComma(c.price)}원</span> <span class="text-[11px] text-slate-500">(별도 ${formatComma(cVat.supply)}원)</span></td>
                                    <td class="py-2.5 px-3.5 text-right"><span class="font-extrabold text-indigo-700">${formatComma(cUnit.perItemInc)}원/개</span></td>
                                    <td class="py-2.5 px-3.5">
                                        <div class="flex flex-col items-center gap-1 min-w-[170px]">
                                            ${diffBadge}
                                            <div class="w-full flex items-center gap-1 text-[9px] text-slate-500">
                                                <span class="w-6 text-blue-600 font-bold">잘넷</span>
                                                <div class="flex-1 bg-slate-100 h-1.5 rounded-full overflow-hidden"><div class="bg-blue-600 h-full" style="width:${ourBarPct}%"></div></div>
                                                <span class="w-6 text-slate-500 font-bold ml-1">타사</span>
                                                <div class="flex-1 bg-slate-100 h-1.5 rounded-full overflow-hidden"><div class="${diffPerItem >= 0 ? 'bg-slate-400' : 'bg-rose-500'} h-full" style="width:${compBarPct}%"></div></div>
                                            </div>
                                        </div>
                                    </td>
                                    <td class="py-2.5 px-3.5 text-center">${safeUrl ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold">판매페이지</a>` : '-'}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            `;
        }

        function calculateDetailModalSim(changedField = 'salePrice') {
            const salePrice = parseNum(document.getElementById('detail_input_salePrice')?.value);
            const prodId = document.getElementById('detail_activeProdId')?.value;
            const prod = products.find(p => p.id === prodId);
            if (!prod) return;

            let coupangMarginRate = parseNum(document.getElementById('detail_input_coupangMarginRate')?.value);
            let coupangSupplyPrice = parseNum(document.getElementById('detail_input_supplyPrice')?.value);
            let ourMarginRate = parseNum(document.getElementById('detail_input_ourMarginRate')?.value);
            let ourPurchaseCost = parseNum(document.getElementById('detail_input_ourCost')?.value);

            if (changedField === 'salePrice' || changedField === 'coupangMarginRate') {
                coupangSupplyPrice = Math.round(salePrice * (1 - coupangMarginRate / 100));
                document.getElementById('detail_input_supplyPrice').value = formatComma(coupangSupplyPrice);
                ourPurchaseCost = Math.round(coupangSupplyPrice * (1 - ourMarginRate / 100));
                document.getElementById('detail_input_ourCost').value = formatComma(ourPurchaseCost);
            } else if (changedField === 'supplyPrice') {
                coupangMarginRate = salePrice > 0 ? ((salePrice - coupangSupplyPrice) / salePrice) * 100 : 0;
                document.getElementById('detail_input_coupangMarginRate').value = coupangMarginRate.toFixed(1);
                ourPurchaseCost = Math.round(coupangSupplyPrice * (1 - ourMarginRate / 100));
                document.getElementById('detail_input_ourCost').value = formatComma(ourPurchaseCost);
            } else if (changedField === 'ourMarginRate') {
                ourPurchaseCost = Math.round(coupangSupplyPrice * (1 - ourMarginRate / 100));
                document.getElementById('detail_input_ourCost').value = formatComma(ourPurchaseCost);
            } else if (changedField === 'ourCost') {
                ourMarginRate = coupangSupplyPrice > 0 ? ((coupangSupplyPrice - ourPurchaseCost) / coupangSupplyPrice) * 100 : 0;
                document.getElementById('detail_input_ourMarginRate').value = ourMarginRate.toFixed(1);
            }

            const coupangMarginAmt = salePrice - coupangSupplyPrice;
            const ourMarginAmt = coupangSupplyPrice - ourPurchaseCost;

            updateDetailModalDisplayValues({ ...prod, coupangSalePrice: salePrice, coupangMarginRate: Number(coupangMarginRate.toFixed(1)), coupangSupplyPrice, ourMarginRate: Number(ourMarginRate.toFixed(1)), ourPurchaseCost, coupangMarginAmt, ourMarginAmt });
            document.getElementById('detail_saveBtn').classList.remove('hidden');
        }

        