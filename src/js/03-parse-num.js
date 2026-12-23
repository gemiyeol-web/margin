function parseNum(val) {
            if (typeof val === 'number') return val;
            if (!val) return 0;
            const cleaned = String(val).replace(/[^\d.-]/g, '');
            const num = parseFloat(cleaned);
            return isNaN(num) ? 0 : num;
        }

        function formatComma(num) {
            const rounded = Math.round(Number(num) || 0);
            return rounded.toLocaleString('ko-KR');
        }

        function getVatBreakdown(vatIncludedAmount) {
            const total = Math.round(Number(vatIncludedAmount) || 0);
            const supply = Math.round(total / 1.1);
            const vat = total - supply;
            return { total, supply, vat };
        }

        function handleCurrencyInput(inputEl) {
            const raw = inputEl.value.replace(/[^\d]/g, '');
            inputEl.value = raw ? parseInt(raw, 10).toLocaleString('ko-KR') : '0';
        }

        function parseColorToHex(inputStr) {
            if (!inputStr) return null;
            const s = String(inputStr).trim();
            const hexMatch = s.match(/^#?([0-9a-fA-F]{6})$/);
            if (hexMatch) return '#' + hexMatch[1].toUpperCase();
            return null;
        }

        function hexToRgbObj(hex) {
            const clean = (hex || '#64748B').replace('#', '');
            const r = parseInt(clean.substring(0, 2), 16) || 100;
            const g = parseInt(clean.substring(2, 4), 16) || 116;
            const b = parseInt(clean.substring(4, 6), 16) || 139;
            return { r, g, b };
        }

        function getCategoryColor(catName) {
            const found = categories.find(c => c.name === (catName || '미분류'));
            return found ? found.color : '#64748B';
        }

        function renderCategoryBadgeHtml(catName) {
            const name = catName || '미분류';
            const hex = getCategoryColor(name);
            const { r, g, b } = hexToRgbObj(hex);
            return `
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold whitespace-nowrap"
                      style="background-color: rgba(${r},${g},${b},0.12); color: ${hex}; border: 1px solid rgba(${r},${g},${b},0.3);">
                    <span class="w-2 h-2 rounded-full shrink-0" style="background-color: ${hex};"></span>
                    ${escapeHtml(name)}
                </span>
            `;
        }

        function getNextUnusedColor() {
            const usedColors = new Set(categories.map(c => (c.color || '').toUpperCase()));
            for (const preset of PRESET_PALETTE) {
                if (!usedColors.has(preset.hex.toUpperCase())) return preset.hex.toUpperCase();
            }
            return '#2563EB';
        }

        function getUnitPriceAnalysis(salePrice, qty, sizeVal, sizeUnit) {
            const validQty = Math.max(1, parseNum(qty) || 1);
            const perItemInc = Math.round(salePrice / validQty);
            const perItemExc = Math.round(perItemInc / 1.1);

            const numSize = parseNum(sizeVal);
            const unitStr = (sizeUnit || '').trim();
            let unitLabel = '';

            if (numSize > 0 && unitStr) {
                const totalSize = validQty * numSize;
                const lowerUnit = unitStr.toLowerCase();
                if (lowerUnit === 'ml' || lowerUnit === 'g') {
                    const per100 = Math.round((salePrice / totalSize) * 100);
                    unitLabel = `100${unitStr}당 ${formatComma(per100)}원`;
                } else {
                    const per1 = Math.round(salePrice / totalSize);
                    unitLabel = `1${unitStr}당 ${formatComma(per1)}원`;
                }
            }

            return {
                qty: validQty,
                perItemInc,
                perItemExc,
                unitLabel,
                specSummary: `입수량 ${validQty}개${numSize > 0 ? ` × ${numSize}${unitStr}` : ''}`
            };
        }

        function getPriceCompetitivenessInfo(prod) {
            const comps = (prod.competitors || []).filter(c => parseNum(c.price) > 0);
            if (comps.length === 0) {
                return {
                    status: 'none',
                    label: '비교없음',
                    badgeHtml: `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-400">-</span>`,
                    avgCompPerItem: 0,
                    diffPercent: 0
                };
            }

            const ourUnit = getUnitPriceAnalysis(prod.coupangSalePrice, prod.qty, prod.sizeVal, prod.sizeUnit);
            const avgCompPerItem = Math.round(
                comps.reduce((acc, c) => {
                    const cQty = Math.max(1, parseNum(c.qty) || 1);
                    return acc + (parseNum(c.price) / cQty);
                }, 0) / comps.length
            );

            if (avgCompPerItem <= 0) {
                return {
                    status: 'none',
                    label: '비교없음',
                    badgeHtml: `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-400">-</span>`,
                    avgCompPerItem: 0,
                    diffPercent: 0
                };
            }

            const ratio = (ourUnit.perItemInc - avgCompPerItem) / avgCompPerItem;
            const diffPercent = Math.round(ratio * 100);

            if (ratio < -0.03) {
                return {
                    status: 'good',
                    label: '가성비 우수 🟢',
                    badgeHtml: `<span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap cursor-pointer hover:bg-emerald-100 transition" onclick="openRatingCriteriaModal()" title="클릭하여 등급 산정 기준 확인">가성비 우수 🟢</span>`,
                    avgCompPerItem,
                    diffPercent
                };
            } else if (ratio <= 0.03) {
                return {
                    status: 'fair',
                    label: '시장 적정 🟡',
                    badgeHtml: `<span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap cursor-pointer hover:bg-amber-100 transition" onclick="openRatingCriteriaModal()" title="클릭하여 등급 산정 기준 확인">시장 적정 🟡</span>`,
                    avgCompPerItem,
                    diffPercent
                };
            } else {
                return {
                    status: 'warning',
                    label: '가격 방어 필요 🔴',
                    badgeHtml: `<span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap cursor-pointer hover:bg-rose-100 transition" onclick="openRatingCriteriaModal()" title="클릭하여 등급 산정 기준 확인">가격 방어 필요 🔴</span>`,
                    avgCompPerItem,
                    diffPercent
                };
            }
        }

let savedSimValues=[];
function showDeskTotals(key,values){
 if(key==='sim')savedSimValues=values;
 if(document.getElementById('tabSection_'+key).classList.contains('hidden'))return;
 const labels=key==='sim'?["잘넷 매입가","쿠팡 공급가","판매가","잘넷 마진"]:['조회 제품','평균 마진율','마진율 15% 미만','경쟁사 등록 제품'];
 values.forEach((v,i)=>{
 document.getElementById('kl'+i).textContent=labels[i];
 const el=document.getElementById('kv'+i);
 el.textContent=key==='sim'?Math.round(v).toLocaleString()+'원':v;
 el.classList.toggle('loss',key==='sim'&&v<0)
 })
}
        function switchMainTab(tab) {
            const secSim = document.getElementById('tabSection_sim');
            const secList = document.getElementById('tabSection_list');
            const btnSim = document.getElementById('mainTabBtn_sim');
            const btnList = document.getElementById('mainTabBtn_list');
            const badge = document.getElementById('navProductCountBadge');
btnSim.setAttribute('aria-current',tab==='sim'?'page':'false');
btnList.setAttribute('aria-current',tab==='list'?'page':'false');
window.refreshGlass?.(true);window.scrollTo(0,0);
            if (tab === 'sim') {
                secSim.classList.remove('hidden');
                secList.classList.add('hidden');


showDeskTotals('sim',savedSimValues);
            } else {
                secSim.classList.add('hidden');
                secList.classList.remove('hidden');



                renderProductList();
            }
        }

        function populateCategoryDropdowns() {
            const dropdowns = document.querySelectorAll('.category-select-dropdown');
            dropdowns.forEach(select => {
                const currentVal = select.value;
                select.innerHTML = categories.map(cat => `<option value="${escapeHtml(cat.name)}">${escapeHtml(cat.name)}</option>`).join('');
                if (categories.some(c => c.name === currentVal)) select.value = currentVal;
            });
            renderCategoryFilterPills();
        }

        function renderCategoryFilterPills() {
            const container = document.getElementById('categoryFilterPills');
            if (!container) return;

            const totalCount = products.length;
            let html = `
                <button onclick="setCategoryFilter('전체')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${activeCategoryFilter === '전체' ? 'bg-slate-900 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                    전체 (${totalCount})
                </button>
            `;

            categories.forEach(cat => {
                const count = products.filter(p => (p.category || '미분류') === cat.name).length;
                const isActive = activeCategoryFilter === cat.name;
                const { r, g, b } = hexToRgbObj(cat.color);
                const styleStr = isActive
                    ? `background-color: ${cat.color}; color: #ffffff; border: 1px solid ${cat.color};`
                    : `background-color: rgba(${r},${g},${b},0.1); color: ${cat.color}; border: 1px solid rgba(${r},${g},${b},0.28);`;

                html += `
                    <button onclick="setCategoryFilter('${escapeHtml(cat.name)}')" style="${styleStr}" class="px-3 py-1.5 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 hover:opacity-90">
                        <span class="w-2 h-2 rounded-full" style="background-color: ${isActive ? '#ffffff' : cat.color};"></span>
                        <span>${escapeHtml(cat.name)} (${count})</span>
                    </button>
                `;
            });
            container.innerHTML = html;
        }

        