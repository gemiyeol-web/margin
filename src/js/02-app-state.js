
        const STORAGE_KEY_PRODUCTS = 'zalnet_coupang_analyzer_v3_products';
        const STORAGE_KEY_CATEGORIES = 'zalnet_coupang_analyzer_v3_categories';
        const STORAGE_KEY_SIM_DRAFT = 'zalnet_coupang_analyzer_v3_sim_draft';

        const PRESET_PALETTE = [
            { name: '슬레이트', hex: '#64748B' },
            { name: '블루', hex: '#2563EB' },
            { name: '에메랄드', hex: '#059669' },
            { name: '앰버', hex: '#D97706' },
            { name: '바이올렛', hex: '#7C3AED' },
            { name: '로즈', hex: '#E11D48' },
            { name: '시안', hex: '#0891B2' },
            { name: '인디고', hex: '#4F46E5' },
            { name: '틸', hex: '#0D9488' },
            { name: '오렌지', hex: '#EA580C' },
            { name: '핑크', hex: '#DB2777' },
            { name: '라임', hex: '#65A30D' }
        ];

        const DEFAULT_CATEGORIES = [
            { name: '미분류', color: '#64748B' },
            { name: '생활용품', color: '#2563EB' },
            { name: '주방/베이킹', color: '#059669' },
            { name: '우양산/패션', color: '#7C3AED' },
            { name: '시니어용품', color: '#D97706' },
            { name: '소형가전', color: '#0891B2' }
        ];

        const DEFAULT_SAMPLE_PRODUCTS = [
            {
                id: 'prod-sample-1',
                name: '에어프라이어 종이호일',
                category: '주방/베이킹',
                qty: 1,
                sizeVal: 50,
                sizeUnit: '매',
                composition: '50매 X 2입',
                coupangSalePrice: 10000,
                coupangMarginRate: 40.0,
                coupangSupplyPrice: 6000,
                ourMarginRate: 25.0,
                ourPurchaseCost: 4500,
                extraCost: 0,
                coupangMarginAmt: 4000,
                ourMarginAmt: 1500,
                memo: '• 무표백 실리콘 코팅 종이호일 샘플 검수 완료',
                reviewDate: new Date().toISOString().slice(0, 10),
                createdAt: Date.now() - 7200000,
                competitors: [
                    {
                        id: 'c-101',
                        brand: '키친아트 에어프라이어 종이호일',
                        price: 11900,
                        qty: 1,
                        sizeVal: 100,
                        sizeUnit: '매',
                        spec: '100매입 1박스',
                        url: 'https://www.coupang.com'
                    }
                ]
            }
        ];

        let categories = [];
        let products = [];
        let selectedProductIds = new Set();
        let expandedCompProductIds = new Set();
        let activeCategoryFilter = '전체';
        let detailOriginalProductSnapshot = null;
        let currentSort = { col: 'createdAt', dir: 'desc' };
        let currentCompSort = { col: 'price', dir: 'asc' };
        let simCalcMode = 'reverse'; // 'reverse' (판매가 기준 역산) | 'forward' (매입가 기준 정산)
        let editCalcMode = 'reverse';





        function setSimCalcMode(mode) {
            simCalcMode = mode;window.refreshGlass?.(true);



            const desc = document.getElementById('sim_modeDescText');
            const cardCost = document.getElementById('simCard_cost');
            const cardSale = document.getElementById('simCard_sale');
            const badgeCost = document.getElementById('simBadge_costBase');
            const badgeSale = document.getElementById('simBadge_saleBase');

            const icons = [
                document.getElementById('simFlowIcon_1'),
                document.getElementById('simFlowIcon_2'),
                document.getElementById('simFlowIcon_3'),
                document.getElementById('simFlowIcon_4')
            ];

            if (mode === 'reverse') {



                if (desc) desc.innerHTML = '🔄 <strong>역산 모드:</strong> 쿠팡 판매가를 기준으로 마진율을 차감하여 납품가와 매입원가를 역산합니다.';
                cardSale?.classList.add('border-2', 'border-amber-400', 'shadow-xs');
                cardCost?.classList.remove('border-2', 'border-blue-500', 'shadow-xs');
                badgeSale?.classList.remove('hidden');
                badgeCost?.classList.add('hidden');
                icons.forEach(ic => { if (ic) ic.className = 'fa-solid fa-arrow-left'; });
                calculateSim('salePrice');
            } else {



                if (desc) desc.innerHTML = '➡️ <strong>정산 모드:</strong> 잘넷 매입원가를 기준으로 마진율을 반영하여 쿠팡 납품가와 판매가를 정산합니다.';
                cardCost?.classList.add('border-2', 'border-blue-500', 'shadow-xs');
                cardSale?.classList.remove('border-2', 'border-amber-400', 'shadow-xs');
                badgeCost?.classList.remove('hidden');
                badgeSale?.classList.add('hidden');
                icons.forEach(ic => { if (ic) ic.className = 'fa-solid fa-arrow-right'; });
                calculateSim('ourCost');
            }
        }

        function toggleEditCalcMode() {
            setEditCalcMode(editCalcMode === 'reverse' ? 'forward' : 'reverse');
        }

        function setEditCalcMode(mode) {
            editCalcMode = mode;
            const btn = document.getElementById('editModeToggleBtn');
            const icon = document.getElementById('editModeToggleIcon');
            const txt = document.getElementById('editModeToggleText');
            const desc = document.getElementById('edit_modeDescText');
            const cardCost = document.getElementById('editCard_cost');
            const cardSale = document.getElementById('editCard_sale');
            const badgeCost = document.getElementById('editBadge_costBase');
            const badgeSale = document.getElementById('editBadge_saleBase');

            if (mode === 'reverse') {
                if (btn) btn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white shadow-xs cursor-pointer';
                if (icon) icon.className = 'fa-solid fa-arrow-rotate-left';
                if (txt) txt.textContent = '역산';
                if (desc) desc.textContent = '🔄 역산 모드(판매가 기준)로 원가 및 마진을 계산합니다.';
                cardSale?.classList.add('border-2', 'border-amber-400');
                cardCost?.classList.remove('border-2', 'border-blue-500');
                badgeSale?.classList.remove('hidden');
                badgeCost?.classList.add('hidden');
                calculateEditModal('salePrice');
            } else {
                if (btn) btn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs cursor-pointer';
                if (icon) icon.className = 'fa-solid fa-arrow-right';
                if (txt) txt.textContent = '정산';
                if (desc) desc.textContent = '➡️ 정산 모드(매입가 기준)로 납품가 및 판매가를 계산합니다.';
                cardCost?.classList.add('border-2', 'border-blue-500');
                cardSale?.classList.remove('border-2', 'border-amber-400');
                badgeCost?.classList.remove('hidden');
                badgeSale?.classList.add('hidden');
                calculateEditModal('ourCost');
            }
        }

        function toggleVatSubDisplay(showVatSub) {
            if (showVatSub) {
                document.body.classList.remove('hide-vat-sub');
            } else {
                document.body.classList.add('hide-vat-sub');
            }
        }

        function saveSimDraft() {
            try {
                const draft = {
                    category: document.getElementById('sim_category')?.value || '주방/베이킹',
                    name: document.getElementById('sim_name')?.value || '',
                    reviewDate: document.getElementById('sim_reviewDate')?.value || '',
                    qty: document.getElementById('sim_qty')?.value || '1',
                    sizeVal: document.getElementById('sim_sizeVal')?.value || '',
                    sizeUnit: document.getElementById('sim_sizeUnit')?.value || '매',
                    composition: document.getElementById('sim_composition')?.value || '',
                    salePrice: document.getElementById('sim_coupangSalePrice')?.value || '10,000',
                    coupangMarginRate: document.getElementById('sim_coupangMarginRate')?.value || '40',
                    ourMarginRate: document.getElementById('sim_ourMarginRate')?.value || '25',
                    memo: document.getElementById('sim_memo')?.value || '',
                    competitors: collectCompetitorsFromContainer('sim_compListContainer')
                };
                sessionStorage.setItem(STORAGE_KEY_SIM_DRAFT, JSON.stringify(draft));
                const ind = document.getElementById('draftStatusIndicator');
                if (ind) {
                    ind.innerHTML = `<i class="fa-solid fa-check text-[10px] text-emerald-600"></i> 임시저장됨 (${new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })})`;
                }
            } catch (e) {}
        }

        function loadSimDraft() {
            try {
                const raw = sessionStorage.getItem(STORAGE_KEY_SIM_DRAFT);
                if (!raw) return false;
                const d = JSON.parse(raw);
                if (!d) return false;

                if (d.category && categories.some(c => c.name === d.category)) {
                    document.getElementById('sim_category').value = d.category;
                }
                if (d.name !== undefined) document.getElementById('sim_name').value = d.name;
                const cleanDate = (d.reviewDate && !String(d.reviewDate).includes('(')) ? d.reviewDate : new Date().toISOString().slice(0, 10);
                document.getElementById('sim_reviewDate').value = cleanDate;
                if (d.qty) document.getElementById('sim_qty').value = d.qty;
                if (d.sizeVal !== undefined) document.getElementById('sim_sizeVal').value = d.sizeVal;
                if (d.sizeUnit) document.getElementById('sim_sizeUnit').value = d.sizeUnit;
                if (d.composition !== undefined) document.getElementById('sim_composition').value = d.composition;
                if (d.salePrice) document.getElementById('sim_coupangSalePrice').value = d.salePrice;
                if (d.coupangMarginRate) document.getElementById('sim_coupangMarginRate').value = d.coupangMarginRate;
                if (d.ourMarginRate) document.getElementById('sim_ourMarginRate').value = d.ourMarginRate;
                if (d.memo !== undefined) document.getElementById('sim_memo').value = d.memo;

                const compContainer = document.getElementById('sim_compListContainer');
                compContainer.innerHTML = '';
                if (Array.isArray(d.competitors) && d.competitors.length > 0) {
                    d.competitors.forEach(c => addCompetitorRow('sim_compListContainer', c, 'sim', false));
                }
                calculateSim('salePrice');
                return true;
            } catch (e) {
                return false;
            }
        }

        