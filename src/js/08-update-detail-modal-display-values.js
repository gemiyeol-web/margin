function updateDetailModalDisplayValues(prod) {
            const vatCost = getVatBreakdown(prod.ourPurchaseCost);
            const vatOurMargin = getVatBreakdown(prod.ourMarginAmt);
            const vatSupply = getVatBreakdown(prod.coupangSupplyPrice);
            const vatCoupangMargin = getVatBreakdown(prod.coupangMarginAmt);
            const vatSale = getVatBreakdown(prod.coupangSalePrice);
            const unitInfo = getUnitPriceAnalysis(prod.coupangSalePrice, prod.qty, prod.sizeVal, prod.sizeUnit);

            document.getElementById('detail_oneRowTableBody').innerHTML = `
                <tr class="align-middle">
                    <td class="py-3 px-3.5 font-extrabold text-slate-900 text-sm">${escapeHtml(prod.name)}</td>
                    <td class="py-3 px-3.5 text-slate-700 font-medium">${escapeHtml(unitInfo.specSummary)}${prod.composition ? ` · ${escapeHtml(prod.composition)}` : ''}</td>
                    <td class="py-3 px-3.5 text-right bg-blue-50/30 border-l border-slate-200"><span class="font-extrabold text-slate-900 text-sm">${formatComma(prod.ourPurchaseCost)}원</span></td>
                    <td class="py-3 px-3.5 text-right bg-blue-50/30 border-r border-slate-200"><span class="font-extrabold text-blue-700 text-sm">${prod.ourMarginRate}%</span> <span class="font-bold">${formatComma(prod.ourMarginAmt)}원</span></td>
                    <td class="py-3 px-3.5 text-right bg-amber-50/30"><span class="font-extrabold text-slate-900 text-sm">${formatComma(prod.coupangSupplyPrice)}원</span></td>
                    <td class="py-3 px-3.5 text-right bg-amber-50/30"><span class="font-extrabold text-amber-800 text-sm">${prod.coupangMarginRate}%</span> <span class="font-bold">${formatComma(prod.coupangMarginAmt)}원</span></td>
                    <td class="py-3 px-3.5 text-right bg-amber-100/30 border-r border-slate-200"><span class="font-extrabold text-amber-950 text-sm">${formatComma(prod.coupangSalePrice)}원</span></td>
                    <td class="py-3 px-3.5 text-right bg-indigo-50/30"><span class="font-extrabold text-indigo-950 text-sm">${formatComma(unitInfo.perItemInc)}원/개</span></td>
                </tr>
            `;

            document.getElementById('detail_costExc').textContent = `VAT 별도: ${formatComma(vatCost.supply)}원`;
            document.getElementById('detail_costVat').textContent = `세액: ${formatComma(vatCost.vat)}원`;
            document.getElementById('detail_ourMarginInc').textContent = `${formatComma(prod.ourMarginAmt)}원 (VAT포함)`;
            document.getElementById('detail_ourMarginExc').textContent = `VAT 별도: ${formatComma(vatOurMargin.supply)}원`;
            document.getElementById('detail_supplyExc').textContent = `VAT 별도: ${formatComma(vatSupply.supply)}원`;
            document.getElementById('detail_supplyVat').textContent = `세액: ${formatComma(vatSupply.vat)}원`;
            document.getElementById('detail_coupangMarginInc').textContent = `${formatComma(prod.coupangMarginAmt)}원 (VAT포함)`;
            document.getElementById('detail_coupangMarginExc').textContent = `VAT 별도: ${formatComma(vatCoupangMargin.supply)}원`;
            document.getElementById('detail_saleExc').textContent = `VAT 별도: ${formatComma(vatSale.supply)}원`;
            document.getElementById('detail_saleVat').textContent = `세액: ${formatComma(vatSale.vat)}원`;
            document.getElementById('detail_perItemInc').textContent = `${formatComma(unitInfo.perItemInc)}원`;
            document.getElementById('detail_perItemExc').textContent = `VAT 별도: ${formatComma(unitInfo.perItemExc)}원`;
            document.getElementById('detail_perUnitLabel').textContent = unitInfo.unitLabel || `입수량 ${unitInfo.qty}개 기준`;
        }

        function resetDetailModalToSaved() {
            if (!detailOriginalProductSnapshot) return;
            openProductDetailModal(detailOriginalProductSnapshot.id);
        }

        function saveDetailModalSimChanges() {
            const prodId = document.getElementById('detail_activeProdId')?.value;
            const idx = products.findIndex(p => p.id === prodId);
            if (idx === -1) return;

            const salePrice = parseNum(document.getElementById('detail_input_salePrice')?.value);
            const coupangMarginRate = parseNum(document.getElementById('detail_input_coupangMarginRate')?.value);
            const coupangSupplyPrice = parseNum(document.getElementById('detail_input_supplyPrice')?.value);
            const ourMarginRate = parseNum(document.getElementById('detail_input_ourMarginRate')?.value);
            const ourPurchaseCost = parseNum(document.getElementById('detail_input_ourCost')?.value);

            products[idx] = {
                ...products[idx],
                coupangSalePrice: salePrice,
                coupangMarginRate: Number(coupangMarginRate.toFixed(1)),
                coupangSupplyPrice,
                ourMarginRate: Number(ourMarginRate.toFixed(1)),
                ourPurchaseCost,
                coupangMarginAmt: salePrice - coupangSupplyPrice,
                ourMarginAmt: coupangSupplyPrice - ourPurchaseCost
            };

            saveProductsToStorage();
            renderProductList();
            showToast('제품 가격 및 마진 변경사항이 저장되었습니다.', 'success');
            openProductDetailModal(prodId);
        }

        function closeProductDetailModal() {
            document.getElementById('productDetailModal').classList.add('hidden');
            document.getElementById('productDetailModal').classList.remove('flex');
        }

        function openRatingCriteriaModal() {
            document.getElementById('ratingCriteriaModal').classList.remove('hidden');
            document.getElementById('ratingCriteriaModal').classList.add('flex');
        }

        function closeRatingCriteriaModal() {
            document.getElementById('ratingCriteriaModal').classList.add('hidden');
            document.getElementById('ratingCriteriaModal').classList.remove('flex');
        }

        function openEditProductModal(id) {
            const prod = products.find(p => p.id === id);
            if (!prod) return;

            populateCategoryDropdowns();
            document.getElementById('edit_id').value = prod.id;
            document.getElementById('edit_category').value = categories.some(c => c.name === prod.category) ? prod.category : '미분류';
            document.getElementById('edit_name').value = prod.name;
            document.getElementById('edit_qty').value = prod.qty || 1;
            document.getElementById('edit_sizeVal').value = prod.sizeVal || '';
            document.getElementById('edit_sizeUnit').value = prod.sizeUnit || '';
            document.getElementById('edit_composition').value = prod.composition || '';
            document.getElementById('edit_reviewDate').value = prod.reviewDate || new Date(prod.createdAt).toISOString().slice(0, 10);
            document.getElementById('edit_coupangSalePrice').value = formatComma(prod.coupangSalePrice);
            document.getElementById('edit_coupangMarginRate').value = prod.coupangMarginRate;
            document.getElementById('edit_coupangSupplyPrice').value = formatComma(prod.coupangSupplyPrice);
            document.getElementById('edit_ourMarginRate').value = prod.ourMarginRate;
            document.getElementById('edit_ourPurchaseCost').value = formatComma(prod.ourPurchaseCost);
            document.getElementById('edit_memo').value = prod.memo || '';

            const compContainer = document.getElementById('edit_compListContainer');
            compContainer.innerHTML = '';
            if (prod.competitors && prod.competitors.length > 0) {
                prod.competitors.forEach(c => addCompetitorRow('edit_compListContainer', c, 'edit', false));
            }

            calculateEditModal('salePrice');
            document.getElementById('editProductModal').classList.remove('hidden');
            document.getElementById('editProductModal').classList.add('flex');
        }

        function closeEditProductModal() {
            document.getElementById('editProductModal').classList.add('hidden');
            document.getElementById('editProductModal').classList.remove('flex');
        }

        function calculateEditModal(changedField = 'salePrice') {
            let salePrice = parseNum(document.getElementById('edit_coupangSalePrice').value);
            const qty = Math.max(1, parseNum(document.getElementById('edit_qty').value) || 1);
            const sizeVal = document.getElementById('edit_sizeVal').value;
            const sizeUnit = document.getElementById('edit_sizeUnit').value;

            let coupangMarginRate = parseNum(document.getElementById('edit_coupangMarginRate').value);
            let coupangSupplyPrice = parseNum(document.getElementById('edit_coupangSupplyPrice').value);
            let ourMarginRate = parseNum(document.getElementById('edit_ourMarginRate').value);
            let ourPurchaseCost = parseNum(document.getElementById('edit_ourPurchaseCost').value);

            if (editCalcMode === 'forward') {
                // 정산 모드 (매입가 ➔ 납품가 ➔ 판매가)
                if (changedField === 'ourCost' || changedField === 'ourMarginRate') {
                    const denomOur = 1 - (ourMarginRate / 100);
                    coupangSupplyPrice = denomOur > 0.01 ? Math.round(ourPurchaseCost / denomOur) : ourPurchaseCost;
                    document.getElementById('edit_coupangSupplyPrice').value = formatComma(coupangSupplyPrice);

                    const denomCoupang = 1 - (coupangMarginRate / 100);
                    salePrice = denomCoupang > 0.01 ? Math.round(coupangSupplyPrice / denomCoupang) : coupangSupplyPrice;
                    document.getElementById('edit_coupangSalePrice').value = formatComma(salePrice);
                } else if (changedField === 'supplyPrice') {
                    ourMarginRate = coupangSupplyPrice > 0 ? ((coupangSupplyPrice - ourPurchaseCost) / coupangSupplyPrice) * 100 : 0;
                    document.getElementById('edit_ourMarginRate').value = ourMarginRate.toFixed(1);

                    const denomCoupang = 1 - (coupangMarginRate / 100);
                    salePrice = denomCoupang > 0.01 ? Math.round(coupangSupplyPrice / denomCoupang) : coupangSupplyPrice;
                    document.getElementById('edit_coupangSalePrice').value = formatComma(salePrice);
                } else if (changedField === 'coupangMarginRate') {
                    const denomCoupang = 1 - (coupangMarginRate / 100);
                    salePrice = denomCoupang > 0.01 ? Math.round(coupangSupplyPrice / denomCoupang) : coupangSupplyPrice;
                    document.getElementById('edit_coupangSalePrice').value = formatComma(salePrice);
                } else if (changedField === 'salePrice') {
                    coupangMarginRate = salePrice > 0 ? ((salePrice - coupangSupplyPrice) / salePrice) * 100 : 0;
                    document.getElementById('edit_coupangMarginRate').value = coupangMarginRate.toFixed(1);
                }
            } else {
                // 역산 모드 (판매가 ➔ 납품가 ➔ 매입가)
                if (changedField === 'salePrice' || changedField === 'coupangMarginRate') {
                    coupangSupplyPrice = Math.round(salePrice * (1 - coupangMarginRate / 100));
                    document.getElementById('edit_coupangSupplyPrice').value = formatComma(coupangSupplyPrice);
                    ourPurchaseCost = Math.round(coupangSupplyPrice * (1 - ourMarginRate / 100));
                    document.getElementById('edit_ourPurchaseCost').value = formatComma(ourPurchaseCost);
                } else if (changedField === 'supplyPrice') {
                    coupangMarginRate = salePrice > 0 ? ((salePrice - coupangSupplyPrice) / salePrice) * 100 : 0;
                    document.getElementById('edit_coupangMarginRate').value = coupangMarginRate.toFixed(1);
                    ourPurchaseCost = Math.round(coupangSupplyPrice * (1 - ourMarginRate / 100));
                    document.getElementById('edit_ourPurchaseCost').value = formatComma(ourPurchaseCost);
                } else if (changedField === 'ourMarginRate') {
                    ourPurchaseCost = Math.round(coupangSupplyPrice * (1 - ourMarginRate / 100));
                    document.getElementById('edit_ourPurchaseCost').value = formatComma(ourPurchaseCost);
                } else if (changedField === 'ourCost') {
                    ourMarginRate = coupangSupplyPrice > 0 ? ((coupangSupplyPrice - ourPurchaseCost) / coupangSupplyPrice) * 100 : 0;
                    document.getElementById('edit_ourMarginRate').value = ourMarginRate.toFixed(1);
                }
            }

            const coupangMarginAmt = salePrice - coupangSupplyPrice;
            const ourMarginAmt = coupangSupplyPrice - ourPurchaseCost;
            const unitInfo = getUnitPriceAnalysis(salePrice, qty, sizeVal, sizeUnit);

            const vatSale = getVatBreakdown(salePrice);
            const vatSupply = getVatBreakdown(coupangSupplyPrice);
            const vatCost = getVatBreakdown(ourPurchaseCost);
            const vatPerItem = getVatBreakdown(unitInfo.perItemInc);

            document.getElementById('edit_vatSub_sale').textContent = `VAT 별도: ${formatComma(vatSale.supply)}원 (세액 ${formatComma(vatSale.vat)}원)`;
            document.getElementById('edit_unitPriceSub').textContent = `개당 판매가 ${formatComma(unitInfo.perItemInc)}원 (VAT 별도: ${formatComma(vatPerItem.supply)}원) ${unitInfo.unitLabel ? `· ${unitInfo.unitLabel}` : ''}`;
            document.getElementById('edit_vatSub_supply').textContent = `VAT 별도: ${formatComma(vatSupply.supply)}원`;
            document.getElementById('edit_vatSub_cost').textContent = `VAT 별도: ${formatComma(vatCost.supply)}원`;
            document.getElementById('edit_marginSummaryTxt').textContent = `잘넷 마진액: ${formatComma(ourMarginAmt)}원 | 쿠팡 마진액: ${formatComma(coupangMarginAmt)}원`;

            updateCompetitorRowsComparison('edit_compListContainer', unitInfo.perItemInc);

            return { salePrice, coupangMarginRate: Number(coupangMarginRate.toFixed(1)), coupangSupplyPrice, ourMarginRate: Number(ourMarginRate.toFixed(1)), ourPurchaseCost, coupangMarginAmt, ourMarginAmt };
        }

        