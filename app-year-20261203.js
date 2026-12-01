const DB_KEY = 'wintercamp_rental_v1';

const HIJRI_MONTHS = [
  '',
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة'
];

const seed = {
  bookings: [],
  expenses: [],
  withdrawals: [],
  devices: [
    { id: 1, name: 'RCF ART 715-A MK5', qty: 2 },
    { id: 2, name: 'سماعة بلوتوث', qty: 1 },
    { id: 3, name: 'MG-12XU ميكسر', qty: 1 },
    { id: 4, name: 'ميكروفون', qty: 4 }
  ]
};

let db = load();

let currentPage = 'home';
let reportMonth = 'all';
let reportYear = String(currentHijri().year);
let bookingSearch = '';
let bookingFilter = 'all';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

/* =====================================================
   تحسينات واجهة Winter Camp
   - اختيار الباقات / كتابة يدوية
   - تكبير شعار الفاتورة
   - منع انقسام نوع المناسبة
===================================================== */

(function injectWinterCampEnhancements() {

  if (
    document.getElementById(
      'wintercamp-enhancement-styles'
    )
  ) {
    return;
  }

  const style =
    document.createElement(
      'style'
    );

  style.id =
    'wintercamp-enhancement-styles';

  style.textContent = `

    .device-package-field{
      display:block;
    }

    .device-package-label-line{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      margin-bottom:8px;
    }

    .optional-badge{
      display:inline-flex;
      align-items:center;
      justify-content:center;
      min-height:24px;
      padding:3px 9px;
      border:1px solid #33424a;
      border-radius:999px;
      color:#8f9aa1;
      background:#0d1418;
      font-size:11px;
      font-weight:700;
      white-space:nowrap;
    }

    .device-mode-tabs{
      display:grid;
      grid-template-columns:1fr 1fr;
      gap:8px;
      margin-bottom:10px;
    }

    .device-mode-btn{
      min-height:42px;
      border:1px solid #2b3941;
      border-radius:12px;
      background:#0d1418;
      color:#98a3a9;
      font-weight:800;
      cursor:pointer;
    }

    .device-mode-btn.active{
      border-color:#25c16f;
      background:rgba(37,193,111,.10);
      color:#dff8e9;
      box-shadow:inset 0 0 0 1px rgba(37,193,111,.12);
    }

    .device-list-section,
    .device-manual-section{
      margin-top:4px;
    }

    .device-list-section.hidden,
    .device-manual-section.hidden{
      display:none !important;
    }

    .device-package-list{
      display:grid;
      gap:8px;
    }

    .device-package{
      width:100%;
      display:grid;
      grid-template-columns:38px 1fr;
      align-items:center;
      gap:10px;
      min-height:58px;
      padding:9px 11px;
      border:1px solid #2b3941;
      border-radius:13px;
      background:#0d1418;
      color:#e8eeee;
      text-align:right;
      cursor:pointer;
    }

    .device-package.selected{
      border-color:#25c16f;
      background:rgba(37,193,111,.09);
      box-shadow:inset 0 0 0 1px rgba(37,193,111,.10);
    }

    .device-package-number{
      width:34px;
      height:34px;
      display:flex;
      align-items:center;
      justify-content:center;
      border-radius:10px;
      background:#172129;
      color:#25c16f;
      font-size:15px;
      font-weight:900;
    }

    .device-package.selected
    .device-package-number{
      background:#25c16f;
      color:#07130c;
    }

    .device-package-text{
      line-height:1.65;
      font-size:12px;
      font-weight:700;
    }

    .device-manual-section input{
      width:100%;
    }

    /* إبقاء حقول الحجز متجاورة مثل التصميم الأصلي */
    .form-row{
      display:grid !important;
      grid-template-columns:repeat(2,minmax(0,1fr)) !important;
      gap:10px !important;
      align-items:end !important;
    }

    .form-row > label{
      min-width:0 !important;
      width:100% !important;
    }

    .hijri-selects{
      display:grid !important;
      grid-template-columns:repeat(3,minmax(0,1fr)) !important;
      gap:8px !important;
      width:100% !important;
    }

    .hijri-selects select{
      min-width:0 !important;
      width:100% !important;
    }

    /* الفاتورة */
    .invoice-header{
      min-height:230px !important;
      overflow:hidden;
    }

    .invoice-logo{
      width:270px !important;
      height:125px !important;
      max-width:74% !important;
      margin:0 auto 4px !important;
      object-fit:contain !important;
      object-position:center !important;
    }

    .customer-extra
    .customer-row:first-child{
      white-space:nowrap;
    }

    .customer-extra
    .customer-row:first-child strong,
    .customer-extra
    .customer-row:first-child b{
      white-space:nowrap;
      overflow-wrap:normal !important;
    }

    /* =====================================================
       تحسين معاينة الفاتورة فقط
       لا يؤثر على مقاس ملف PDF عند التصدير
    ===================================================== */

    .invoice-preview-scroll{
      display:block !important;
      width:100% !important;
      max-width:100% !important;
      overflow:hidden !important;
      padding:6px 0 10px !important;
      direction:ltr !important;
    }

    #invoicePaper.invoice-a4{
      margin:0 !important;
      transform-origin:top left !important;
      box-shadow:0 7px 22px rgba(0,0,0,.22) !important;
    }

    /* نفس خط الصنف للكمية وسعر الوحدة والإجمالي */
    .invoice-products tbody td,
    .invoice-products tbody td strong,
    .invoice-products .product-title strong{
      font-size:15px !important;
      font-weight:800 !important;
      line-height:1.55 !important;
    }

    /* تقليل المسافات البيضاء بين محتوى الفاتورة */
    .invoice-products{
      margin-bottom:12px !important;
    }

    .invoice-lower{
      margin-top:10px !important;
      margin-bottom:8px !important;
    }

    .invoice-summary{
      margin-bottom:0 !important;
    }

    .invoice-green-footer{
      position:relative !important;
      inset:auto !important;
      bottom:auto !important;
      left:auto !important;
      right:auto !important;
      margin-top:16px !important;
    }

    @media (max-width:600px){

      .device-package{
        grid-template-columns:34px 1fr;
      }

      .device-package-text{
        font-size:11.5px;
      }

      .invoice-logo{
        width:240px !important;
        height:112px !important;
      }


    }

  `;

  document.head.appendChild(
    style
  );

})();



/* =====================================================
   التخزين
===================================================== */

/* =====================================================
   تصميم الفاتورة المعتمد - Winter Camp
   الشعار في الوسط + تموجات أعلى اليسار
   بدون توقيع وبدون ضريبة
===================================================== */

(function injectApprovedInvoiceDesign() {

  if (document.getElementById('wintercamp-approved-invoice-style')) {
    return;
  }

  const style = document.createElement('style');
  style.id = 'wintercamp-approved-invoice-style';

  style.textContent = `

    .invoice-preview-scroll{
      width:100% !important;
      overflow:hidden !important;
      display:block !important;
      position:relative !important;
      padding:0 !important;
      margin:0 auto 8px !important;
      direction:ltr !important;
    }

    #invoicePaper.invoice-a4{
      width:794px !important;
      height:1123px !important;
      min-width:794px !important;
      min-height:1123px !important;
      max-width:794px !important;
      max-height:1123px !important;
      background:#fff !important;
      color:#111 !important;
      overflow:hidden !important;
      box-shadow:0 10px 32px rgba(0,0,0,.18);
      border-radius:0 !important;
      position:absolute !important;
      top:0 !important;
      left:50% !important;
      margin:0 !important;
      display:block !important;
      flex:0 0 auto !important;
    }

    .wc-invoice{
      --wc-green:#066b3d;
      --wc-green-dark:#04522f;
      --wc-green-soft:#e9f4ee;
      --wc-line:#cfdad4;
      --wc-muted:#66736c;

      width:100%;
      height:100%;
      box-sizing:border-box;
      position:relative;
      display:flex;
      flex-direction:column;
      padding:30px 52px 24px;
      direction:rtl;
      font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif;
      background:
        radial-gradient(circle at 96% 5%, rgba(6,107,61,.09), transparent 18%),
        #fff;
      overflow:hidden;
    }

    .wc-invoice::before{
      content:"";
      position:absolute;
      top:0;
      right:0;
      width:150px;
      height:132px;
      background:
        radial-gradient(circle, rgba(223,188,108,.85) 1.7px, transparent 1.9px) 76px 14px / 10px 10px repeat,
        repeating-linear-gradient(45deg, transparent 0 17px, rgba(255,255,255,.16) 17px 18px),
        linear-gradient(135deg,#0b8a51 0%,#055b35 100%);
      border-bottom-left-radius:76px;
      z-index:0;
    }

    .wc-invoice::after{
      content:"";
      position:absolute;
      top:27px;
      right:40px;
      width:56px;
      height:56px;
      border:1.5px solid rgba(255,255,255,.28);
      transform:rotate(45deg);
      z-index:1;
      box-sizing:border-box;
      box-shadow:
        12px 12px 0 -11px rgba(255,255,255,.22),
        24px 24px 0 -23px rgba(255,255,255,.14);
    }

    .wc-top-waves{
      position:absolute;
      left:-18px;
      top:12px;
      width:310px;
      height:150px;
      opacity:.22;
      pointer-events:none;
      z-index:0;
    }

    .wc-top-waves span{
      position:absolute;
      left:0;
      width:310px;
      height:58px;
      border-top:1.8px solid #118457;
      border-radius:50%;
      transform:rotate(-7deg);
    }

    .wc-top-waves span:nth-child(1){top:5px}
    .wc-top-waves span:nth-child(2){top:14px}
    .wc-top-waves span:nth-child(3){top:23px}
    .wc-top-waves span:nth-child(4){top:32px}
    .wc-top-waves span:nth-child(5){top:41px}
    .wc-top-waves span:nth-child(6){top:50px}
    .wc-top-waves span:nth-child(7){top:59px}
    .wc-top-waves span:nth-child(8){top:68px}

    .wc-invoice-header{
      position:relative;
      z-index:2;
      text-align:center;
      padding-top:2px;
      margin-bottom:14px;
    }

    .wc-invoice-logo{
      display:block;
      width:240px;
      height:96px;
      object-fit:contain;
      margin:0 auto 2px;
    }

    .wc-brand-name{
      color:#111;
      font-size:17px;
      font-weight:700;
      letter-spacing:2.4px;
      direction:ltr;
      margin-top:-2px;
    }

    .wc-brand-ar{
      font-size:15px;
      font-weight:700;
      color:#27352e;
      margin-top:3px;
    }

    .wc-invoice-title{
      margin:10px auto 0;
      width:max-content;
      color:var(--wc-green);
      font-size:34px;
      font-weight:900;
      line-height:1;
      padding:0 18px 9px;
      border-bottom:2px solid var(--wc-green);
    }

    .wc-meta{
      display:grid;
      grid-template-columns:1fr 1fr;
      gap:14px;
      margin-bottom:14px;
      position:relative;
      z-index:2;
    }

    .wc-meta-card{
      min-height:78px;
      border:1px solid var(--wc-line);
      border-radius:12px;
      background:#fff;
      display:grid;
      grid-template-columns:46px 1fr;
      align-items:center;
      padding:10px 16px;
      text-align:center;
    }

    .wc-meta-icon{
      width:38px;
      height:38px;
      border-radius:10px;
      display:flex;
      align-items:center;
      justify-content:center;
      color:var(--wc-green);
      background:var(--wc-green-soft);
      font-size:20px;
      font-weight:900;
    }

    .wc-meta-label{
      display:block;
      font-size:12px;
      color:var(--wc-muted);
      margin-bottom:4px;
    }

    .wc-meta-value{
      display:block;
      font-size:16px;
      font-weight:900;
      color:#151b18;
      line-height:1.45;
    }

    .wc-customer-box{
      position:relative;
      z-index:2;
      border:1px solid var(--wc-line);
      border-radius:14px;
      padding:25px 18px 14px;
      margin-bottom:15px;
      display:grid;
      grid-template-columns:1fr 1fr;
      gap:0;
      min-height:172px;
    }

    .wc-customer-tab{
      position:absolute;
      top:-14px;
      right:24px;
      background:linear-gradient(180deg,#087746,#055c36);
      color:#fff;
      border-radius:8px 8px 5px 5px;
      padding:7px 24px;
      font-size:14px;
      font-weight:800;
      box-shadow:0 4px 10px rgba(6,107,61,.14);
    }

    .wc-customer-col{
      padding:0 18px;
    }

    .wc-customer-col + .wc-customer-col{
      border-right:1px dashed #d9e1dd;
    }

    .wc-data-row{
      display:grid;
      grid-template-columns:100px 1fr;
      gap:8px;
      align-items:center;
      min-height:39px;
      border-bottom:1px dashed #e1e6e3;
      font-size:13px;
    }

    .wc-data-row:last-child{
      border-bottom:0;
    }

    .wc-data-label{
      color:#68736d;
    }

    .wc-data-value{
      color:#151b18;
      font-weight:800;
      overflow-wrap:anywhere;
    }
.wc-phone-value{
  text-align:right !important;
  justify-self:stretch !important;
  direction:ltr !important;
  unicode-bidi:isolate !important;
}
    .wc-section-title{
      display:flex;
      align-items:center;
      justify-content:center;
      gap:12px;
      color:var(--wc-green);
      font-size:14px;
      font-weight:800;
      margin:0 0 7px;
    }

    .wc-section-title::before,
    .wc-section-title::after{
      content:"";
      height:1px;
      background:#d7e1dc;
      flex:1;
    }

    .wc-products{
      width:100%;
      table-layout:fixed;
      border-collapse:separate;
      border-spacing:0;
      border:1px solid var(--wc-line);
      border-radius:12px;
      overflow:hidden;
      margin:0 0 15px;
      position:relative;
      z-index:2;
    }

    .wc-products th{
      background:linear-gradient(180deg,#087746,#055d37);
      color:#fff;
      font-size:13px;
      font-weight:800;
      padding:10px 6px;
      border-left:1px solid rgba(255,255,255,.16);
    }

    .wc-products td{
      background:#fff;
      color:#111;
      padding:14px 8px;
      height:82px;
      text-align:center;
      vertical-align:middle;
      border-left:1px solid #d7dfdb;
      border-top:1px solid #d7dfdb;
      font-size:15px !important;
      font-weight:800 !important;
      line-height:1.55;
    }

    .wc-products th:last-child,
    .wc-products td:last-child{
      border-left:0;
    }

    .wc-products .wc-item{
      width:46%;
    }

    .wc-products .wc-small{
      width:12%;
    }

    .wc-products .wc-money{
      width:15%;
    }

    .wc-products .wc-item-cell{
      text-align:right;
      font-size:15px !important;
      font-weight:800 !important;
    }

    .wc-bottom-grid{
      display:grid;
      grid-template-columns:43% 57%;
      gap:14px;
      position:relative;
      z-index:2;
      margin-bottom:12px;
      align-items:stretch;
    }

    .wc-totals{
      border:1px solid var(--wc-line);
      border-radius:12px;
      overflow:hidden;
      background:#fff;
    }

    .wc-total-row{
      display:grid;
      grid-template-columns:1fr auto;
      align-items:center;
      min-height:46px;
      padding:0 14px;
      border-bottom:1px solid #dce4e0;
      font-size:13px;
    }

    .wc-total-row:last-child{
      border-bottom:0;
    }

    .wc-total-row strong{
      font-size:16px;
      color:#111;
    }

    .wc-total-row.wc-grand{
      min-height:60px;
      background:linear-gradient(180deg,#087746,#055d37);
      color:#fff;
      font-weight:900;
    }

    .wc-total-row.wc-grand strong{
      color:#fff;
      font-size:22px;
    }

    .wc-summary-card{
      border:1px solid var(--wc-line);
      border-radius:12px;
      background:#fff;
      padding:14px 18px;
      min-height:206px;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:flex-start;
    }

    .wc-words-label{
      align-self:flex-start;
      color:#67736d;
      font-size:12px;
      margin-bottom:6px;
    }

    .wc-words{
      width:100%;
      color:var(--wc-green);
      font-size:18px;
      font-weight:900;
      text-align:center;
      line-height:1.55;
      margin-bottom:8px;
    }

    .wc-stamp{
      width:132px;
      height:132px;
      object-fit:contain;
      margin-top:auto;
    }

    .wc-notes{
      min-height:62px;
      border:1px solid var(--wc-line);
      border-radius:12px;
      background:#fff;
      padding:10px 16px;
      position:relative;
      z-index:2;
      margin-bottom:12px;
      display:grid;
      grid-template-columns:120px 1fr;
      align-items:center;
      gap:8px;
    }

    .wc-notes-label{
      color:var(--wc-green);
      font-weight:800;
      font-size:13px;
    }

    .wc-notes-text{
      color:#202822;
      font-size:13px;
      font-weight:700;
    }

    .wc-footer{
  margin-top:auto;
  height:58px;
  min-height:58px;

  position:relative;
  z-index:2;

  background:linear-gradient(
    90deg,
    #04522f,
    #087746
  );

  color:#fff;

  border-radius:
    0 0 14px 14px;

  font-size:12px;
  font-weight:700;

  direction:ltr !important;
}


/* Winter Camp — أقصى اليمين */
.wc-footer-brand{
  position:absolute;

  right:20px;
  top:50%;

  transform:translateY(-50%);

  white-space:nowrap !important;

  text-align:right;

  direction:ltr !important;
}


/* أبها - المملكة العربية السعودية — الوسط */
.wc-footer-location{
  position:absolute;

  left:50%;
  top:50%;

  transform:
    translate(-50%,-50%);

  white-space:nowrap !important;

  text-align:center;

  direction:rtl !important;
}


/* واتساب + الرقم — أقصى اليسار */
.wc-footer-phone{
  position:absolute;

  left:20px;
  top:50%;

  transform:translateY(-50%);

  display:flex;
  align-items:center;
  justify-content:flex-start;

  gap:6px;

  white-space:nowrap !important;

  direction:ltr !important;
}


/* أيقونة واتساب */
.wc-whatsapp-svg{
  width:18px;
  height:18px;

  color:#fff;

  flex:0 0 auto;
}
    .invoice-actions{
      margin-top:14px !important;
    }

    @media(max-width:600px){
      .invoice-preview-scroll{
        overflow:hidden !important;
      }
    }

  `;

  document.head.appendChild(style);

})();



/* Expense category cards and expense-history modal only. */
(function injectExpenseHistoryStyles() {
  if (document.getElementById('wk-expense-history-styles')) return;
  const style = document.createElement('style');
  style.id = 'wk-expense-history-styles';
  style.textContent = `
    .expense-category-list { display:grid; gap:11px; margin-top:14px; }
    .expense-category-card {
      width:100%; display:flex; align-items:center; justify-content:space-between;
      gap:14px; padding:16px 15px; text-align:right; cursor:pointer;
      color:var(--text,#e8eeee); background:linear-gradient(145deg,#151e23,#10171b);
      border:1px solid #2b3941; border-radius:17px; font:inherit;
    }
    .expense-category-card:active { border-color:var(--green,#25c16f); background:#19251f; }
    .expense-category-info { display:grid; gap:5px; min-width:0; }
    .expense-category-name { font-size:16px; font-weight:900; overflow-wrap:anywhere; }
    .expense-category-meta { font-size:11px; color:var(--muted,#95a3a9); }
    .expense-category-money { display:grid; justify-items:end; gap:5px; flex-shrink:0; }
    .expense-category-money strong { color:var(--red,#ff6b6b); font-size:17px; }
    .expense-category-money small { color:var(--green,#25c16f); font-size:10px; }
    .expense-history { display:grid; gap:14px; }
    .expense-history-summary {
      display:flex; justify-content:space-between; align-items:center; gap:12px;
      background:#15211c; border:1px solid rgba(37,193,111,.25);
      padding:15px; border-radius:15px;
    }
    .expense-history-summary span { color:#b5c8be; font-size:12px; }
    .expense-history-summary strong { color:var(--green,#25c16f); font-size:18px; }
    .expense-history-list { display:grid; gap:9px; max-height:55vh; overflow:auto; }
    .expense-history-row {
      display:flex; align-items:center; justify-content:space-between; gap:12px;
      padding:12px; background:#151e23; border:1px solid rgba(255,255,255,.06);
      border-radius:13px;
    }
    .expense-history-main { min-width:0; flex:1; display:grid; gap:5px; }
    .expense-history-amount { font-weight:900; color:var(--red,#ff6b6b); }
    .expense-history-date, .expense-history-note { font-size:11px; color:var(--muted,#95a3a9); overflow-wrap:anywhere; }
    .expense-history-actions { display:flex; align-items:center; gap:12px; flex-shrink:0; }
    .expense-history-add {
      width:100%; min-height:45px; border:1px solid rgba(37,193,111,.4);
      background:rgba(37,193,111,.1); color:var(--green,#25c16f);
      border-radius:13px; font-weight:900; font-size:13px; cursor:pointer;
    }
    .expense-month { border:1px solid #29363e; border-radius:13px; background:#151e23; }
    .expense-month summary { cursor:pointer; padding:14px; display:flex; justify-content:space-between; align-items:center; gap:10px; list-style:none; }
    .expense-month summary::-webkit-details-marker { display:none; }
    .expense-month summary span::before { content:'‹'; display:inline-block; margin-left:8px; color:#95a3a9; }
    .expense-month[open] summary span::before { transform:rotate(-90deg); }
    .expense-month summary strong { color:var(--red,#ff6b6b); }
    .expense-month-content { display:grid; gap:9px; padding:0 10px 10px; }
    .expense-locked-name { opacity:.85; }
  `;
  document.head.appendChild(style);
})();


function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function load() {
  try {
    const saved = localStorage.getItem(DB_KEY);

    if (!saved) {
      return clone(seed);
    }

    const data = JSON.parse(saved);

    if (!Array.isArray(data.bookings)) {
      data.bookings = [];
    }

    if (!Array.isArray(data.expenses)) {
      data.expenses = [];
    }

    if (!Array.isArray(data.withdrawals)) {
      data.withdrawals = [];

      // ترحيل المسحوبات القديمة من المصاريف تلقائياً مرة واحدة
      const oldPartnerExpenses = [];
      const operatingExpenses = [];

      data.expenses.forEach(item => {
        const name = String(item.item || '')
          .trim()
          .replace(/\s+/g, ' ');

        if (
          ['انا', 'أنا', 'ثامر'].includes(name)
        ) {
          oldPartnerExpenses.push({
            id:
              Number(item.id) ||
              Date.now() +
              oldPartnerExpenses.length,

            partner:
              name === 'ثامر'
                ? 'ثامر'
                : 'عبدالله',

            amount:
              Number(item.amount || 0),

            date:
              item.date || todayISO(),

            note:
              'تم ترحيله تلقائياً من المصاريف'
          });

        } else {

          operatingExpenses.push(item);

        }
      });

      data.withdrawals =
        oldPartnerExpenses;

      data.expenses =
        operatingExpenses;
    }

    if (!Array.isArray(data.devices)) {
      data.devices =
        clone(seed.devices);
    }

    return data;

  } catch (error) {

    console.error(error);

    return clone(seed);
  }
}

function save() {
  localStorage.setItem(
    DB_KEY,
    JSON.stringify(db)
  );
}


/* =====================================================
   أدوات عامة
===================================================== */

function esc(text = '') {
  return String(text).replace(
    /[&<>"']/g,
    c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[c])
  );
}

function money(value) {
  return new Intl.NumberFormat(
    'ar-SA',
    {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }
  ).format(
    Number(value || 0)
  ) + ' ر.س';
}


/* =====================================================
   التاريخ
===================================================== */

function todayISO() {
  const d = new Date();

  return (
    d.getFullYear() +
    '-' +
    String(
      d.getMonth() + 1
    ).padStart(2, '0') +
    '-' +
    String(
      d.getDate()
    ).padStart(2, '0')
  );
}

function getHijriParts(isoDate) {

  try {

    const date =
      new Date(
        isoDate +
        'T12:00:00'
      );

    const formatter =
      new Intl.DateTimeFormat(
        'en-u-ca-islamic-umalqura',
        {
          day: 'numeric',
          month: 'numeric',
          year: 'numeric',
          timeZone:
            'Asia/Riyadh'
        }
      );

    const parts =
      formatter.formatToParts(
        date
      );

    return {

      day:
        Number(
          parts.find(
            x =>
              x.type === 'day'
          )?.value
        ),

      month:
        Number(
          parts.find(
            x =>
              x.type === 'month'
          )?.value
        ),

      year:
        Number(
          parts.find(
            x =>
              x.type === 'year'
          )?.value
        )

    };

  } catch {

    return {
      day: 1,
      month: 1,
      year: 1448
    };

  }
}

function currentHijri() {
  return getHijriParts(
    todayISO()
  );
}

function hijriFull(isoDate) {

  const h =
    getHijriParts(
      isoDate
    );

  return (
    `${h.day} ` +
    `${HIJRI_MONTHS[h.month]} ` +
    `${h.year} هـ`
  );
}

function dayName(isoDate) {

  try {

    return new Intl.DateTimeFormat(
      'ar-SA',
      {
        weekday: 'long',
        timeZone:
          'Asia/Riyadh'
      }
    ).format(
      new Date(
        isoDate +
        'T12:00:00'
      )
    );

  } catch {

    return '';

  }
}

function hijriWithDay(isoDate) {

  return (
    `${dayName(isoDate)}، ` +
    `${hijriFull(isoDate)}`
  );

}

function hijriToGregorian(
  hijriYear,
  hijriMonth,
  hijriDay
) {

  hijriYear =
    Number(hijriYear);

  hijriMonth =
    Number(hijriMonth);

  hijriDay =
    Number(hijriDay);


  const estimatedYear =
    Math.floor(
      hijriYear *
      0.970224 +
      621.5774
    );


  const start =
    new Date(
      estimatedYear - 1,
      0,
      1,
      12,
      0,
      0
    );


  for (
    let offset = 0;
    offset < 900;
    offset++
  ) {

    const date =
      new Date(start);


    date.setDate(
      start.getDate() +
      offset
    );


    const iso =
      `${date.getFullYear()}-` +
      `${String(
        date.getMonth() + 1
      ).padStart(2, '0')}-` +
      `${String(
        date.getDate()
      ).padStart(2, '0')}`;


    const h =
      getHijriParts(
        iso
      );


    if (
      h.year === hijriYear &&
      h.month === hijriMonth &&
      h.day === hijriDay
    ) {

      return iso;

    }

  }


  return null;
}


/* =====================================================
   حقول التاريخ
===================================================== */

function hijriDateFields(
  isoDate = todayISO(),
  prefix = 'date'
) {

  const selected =
    getHijriParts(
      isoDate
    );

  const current =
    currentHijri();


  let days = '';
  let months = '';
  let years = '';


  for (
    let day = 1;
    day <= 30;
    day++
  ) {

    days += `
      <option
        value="${day}"
        ${
          day === selected.day
            ? 'selected'
            : ''
        }>
        ${day}
      </option>
    `;
  }


  for (
    let month = 1;
    month <= 12;
    month++
  ) {

    months += `
      <option
        value="${month}"
        ${
          month === selected.month
            ? 'selected'
            : ''
        }>
        ${HIJRI_MONTHS[month]}
      </option>
    `;
  }


  for (
    let year = 1446;
    year <= current.year + 5;
    year++
  ) {

    years += `
      <option
        value="${year}"
        ${
          year === selected.year
            ? 'selected'
            : ''
        }>
        ${year} هـ
      </option>
    `;
  }


  return `
    <label>

      التاريخ الهجري

      <div class="hijri-selects">

        <select
          name="${prefix}_day"
          required>

          ${days}

        </select>


        <select
          name="${prefix}_month"
          required>

          ${months}

        </select>


        <select
          name="${prefix}_year"
          required>

          ${years}

        </select>

      </div>

    </label>
  `;
}


/* =====================================================
   الحسابات
===================================================== */

function totals(
  bookings = db.bookings,
  expenses = db.expenses
) {

  const revenue =
    bookings.reduce(
      (sum, item) =>
        sum +
        Number(
          item.agreed || 0
        ),
      0
    );


  const paid =
    bookings.reduce(
      (sum, item) =>
        sum +
        Number(
          item.paid || 0
        ),
      0
    );


  const expensesTotal =
    expenses.reduce(
      (sum, item) =>
        sum +
        Number(
          item.amount || 0
        ),
      0
    );


  return {

    revenue,

    paid,

    remaining:
      revenue - paid,

    expenses:
      expensesTotal,

    profit:
      revenue -
      expensesTotal

  };
}


function status(booking) {

  const remaining =
    Number(
      booking.agreed || 0
    ) -
    Number(
      booking.paid || 0
    );


  if (
    remaining <= 0
  ) {

    return [
      'مدفوعة بالكامل',
      'paid'
    ];

  }


  if (
    Number(
      booking.paid || 0
    ) > 0
  ) {

    return [
      'مدفوعة جزئياً',
      'partial'
    ];

  }


  return [
    'لم يتم الدفع',
    'unpaid'
  ];
}


/* =====================================================
   الرئيسية
===================================================== */

function homeView() {

  const t =
    totals();


  const upcoming =
    [...db.bookings]

      .filter(
        b =>
          b.date >= todayISO()
      )

      .sort(
        (a, b) =>
          a.date.localeCompare(
            b.date
          )
      )

      .slice(
        0,
        5
      );


  return `

    <section class="hero">

      <div>

        <h2>
          مرحباً بك 👋
        </h2>

        <p>
          ملخص نشاط Winter Camp
        </p>

      </div>

    </section>


    <div class="cards">


      <div class="stat-card stat-revenue">

        <div class="stat-card-top">

          <span class="label">
            إجمالي الإيرادات
          </span>


          <span class="dashboard-icon green-icon">

            <svg viewBox="0 0 24 24">

              <path
                d="M4 18L10 12L14 16L21 7"
              />

              <path
                d="M15 7H21V13"
              />

            </svg>

          </span>

        </div>


        <span class="value green">

          ${money(
            t.revenue
          )}

        </span>


        <small class="stat-description">
          الحجوزات المسجلة
        </small>

      </div>


      <div class="stat-card stat-expenses">

        <div class="stat-card-top">

          <span class="label">
            إجمالي المصاريف
          </span>


          <span class="report-stat-icon report-expense-icon">

            <svg viewBox="0 0 24 24">

              <rect
                x="3"
                y="6"
                width="18"
                height="14"
                rx="3"
              />

              <path
                d="M3 10H21"
              />

              <path
                d="M16 15H18"
              />

            </svg>

          </span>

        </div>


        <span class="value red">

          ${money(
            t.expenses
          )}

        </span>


        <small class="stat-description">
          المصروفات المسجلة
        </small>

      </div>


      <div class="stat-card stat-profit">

        <div class="stat-card-top">

          <span class="label">
            صافي الربح
          </span>


          <span class="dashboard-icon blue-icon">

            <svg viewBox="0 0 24 24">

              <path
                d="M4 20V13"
              />

              <path
                d="M10 20V8"
              />

              <path
                d="M16 20V4"
              />

              <path
                d="M22 20H2"
              />

            </svg>

          </span>

        </div>


        <span class="value blue">

          ${money(
            t.profit
          )}

        </span>


        <small class="stat-description">
          الإيرادات ناقص المصاريف
        </small>

      </div>
      <div class="stat-card stat-remaining">

        <div class="stat-card-top">

          <span class="label">
            المتبقي للتحصيل
          </span>


          <span class="report-stat-icon report-remaining-icon">

            <svg viewBox="0 0 24 24">

              <circle
                cx="12"
                cy="12"
                r="9"
              />

              <path
                d="M12 7V12L15 14"
              />

            </svg>

          </span>

        </div>


        <span class="value gold">

          ${money(
            t.remaining
          )}

        </span>


        <small class="stat-description">
          المبالغ المتبقية من العملاء
        </small>

      </div>

    </div>


    <div class="section-head">

      <h3>
        الحجوزات القادمة
      </h3>


      <button
        class="link-btn"
        data-go="bookings">

        عرض الكل

      </button>

    </div>


    ${
      upcoming.length

        ? upcoming
            .map(
              bookingCard
            )
            .join('')

        : `
          <div class="empty">
            لا توجد حجوزات قادمة
          </div>
        `
    }

  `;
}


/* =====================================================
   بطاقة الحجز
===================================================== */

function bookingCard(
  booking
) {

  const [
    statusText,
    statusClass
  ] =
    status(
      booking
    );


  const remaining =
    Math.max(
      0,
      Number(
        booking.agreed || 0
      ) -
      Number(
        booking.paid || 0
      )
    );


  const customerWhatsApp = wkCustomerWhatsAppUrl(booking.phone);

  return `

    <article class="booking-card">

      <div class="booking-top">

        <div>

          <div class="booking-name">

            ${esc(
              booking.name
            )}

          </div>


          <div class="booking-meta">

            <div>
              🔊
              ${esc(
                booking.device
              )}
            </div>


            <div>
              📍
              ${esc(
                booking.location
              )}
            </div>


            <div>
              📅
              ${hijriWithDay(
                booking.date
              )}
            </div>


            ${
              booking.phone

                ? `
                  <div>
                    ☎
                    ${esc(
                      booking.phone
                    )}
                  </div>
                `

                : ''
            }

          </div>


          <span class="badge ${statusClass}">

            ${statusText}

          </span>

        </div>


        <div class="amount${customerWhatsApp ? ' wk-customer-contact-column' : ''}">

          ${money(
            booking.agreed
          )}


          <small>

            متبقي

            <span class="red">

              ${money(
                remaining
              )}

            </span>

          </small>

          ${customerWhatsApp ? `<a class="wk-customer-whatsapp" href="${esc(customerWhatsApp)}" target="_blank" rel="noopener noreferrer" aria-label="التواصل مع العميل عبر واتساب" title="التواصل مع العميل عبر واتساب">${wkCustomerWhatsAppIcon()}</a>` : ''}

        </div>

      </div>


      <div class="card-actions">

        <button
          class="small-btn"
          data-detail="${booking.id}">

          تفاصيل

        </button>


        <button
          class="small-btn primary"
          data-invoice="${booking.id}">

          عرض الفاتورة

        </button>

        <button type="button" class="small-btn wk-dispatch-btn" data-wk-dispatch="${esc(booking.id)}" aria-label="مشاركة مهمة التوصيل عبر واتساب" title="مشاركة مهمة التوصيل عبر واتساب">${wkDispatchIcons()}</button>

      </div>

    </article>

  `;
}


/* =====================================================
   البحث
===================================================== */

function normalizePhone(
  value
) {

  return String(
    value || ''
  ).replace(
    /[^\d٠-٩]/g,
    ''
  );

}


function normalizeSearch(
  value
) {

  return String(
    value || ''
  )
    .trim()
    .toLowerCase();

}


function getFilteredBookings() {

  let bookings =
    [...db.bookings];


  const today =
    todayISO();


  if (
    bookingFilter ===
    'upcoming'
  ) {

    bookings =
      bookings.filter(
        item =>
          item.date >= today
      );

  }


  if (
    bookingFilter ===
    'past'
  ) {

    bookings =
      bookings.filter(
        item =>
          item.date < today
      );

  }


  const search =
    normalizeSearch(
      bookingSearch
    );


  const phoneSearch =
    normalizePhone(
      bookingSearch
    );


  if (search) {

    bookings =
      bookings.filter(
        item => {

          const name =
            normalizeSearch(
              item.name
            );


          const phone =
            normalizePhone(
              item.phone
            );


          return (

            name.includes(
              search
            )

            ||

            (
              phoneSearch &&
              phone.includes(
                phoneSearch
              )
            )

          );

        }
      );

  }


  bookings.sort(
    (a, b) =>
      b.date.localeCompare(
        a.date
      )
  );


  return bookings;

}


/* =====================================================
   صفحة الحجوزات
===================================================== */

function bookingsView() {

  const bookings =
    getFilteredBookings();


  const title =

    bookingFilter ===
    'upcoming'

      ? 'الحجوزات القادمة'

      : bookingFilter ===
        'past'

        ? 'الحجوزات السابقة'

        : 'جميع الحجوزات';


  return `

    <div class="bookings-tools">

      <div class="booking-search-box">

        <span class="search-icon">

          <svg viewBox="0 0 24 24">

            <circle
              cx="11"
              cy="11"
              r="7"
            />

            <path
              d="M20 20L16.5 16.5"
            />

          </svg>

        </span>


        <input
          id="bookingSearch"
          type="text"
          inputmode="search"
          autocomplete="off"
          autocorrect="off"
          spellcheck="false"
          enterkeyhint="search"
          placeholder="بحث بالاسم أو رقم الجوال"
          value="${esc(
            bookingSearch
          )}">

      </div>


      <div class="booking-filter-tabs">

        <button
          data-booking-filter="all"
          class="${
            bookingFilter === 'all'
              ? 'active'
              : ''
          }">

          الكل

        </button>


        <button
          data-booking-filter="upcoming"
          class="${
            bookingFilter ===
            'upcoming'

              ? 'active'
              : ''
          }">

          القادمة

        </button>


        <button
          data-booking-filter="past"
          class="${
            bookingFilter === 'past'
              ? 'active'
              : ''
          }">

          السابقة

        </button>

      </div>

    </div>


    <div class="section-head">

      <h3>

        ${title}

      </h3>


      <span
        id="bookingCount"
        class="count-badge">

        ${bookings.length}

      </span>

    </div>


    <div id="bookingResults">

      ${
        bookings.length

          ? bookings
              .map(
                bookingCard
              )
              .join('')

          : `
            <div class="empty">
              لا توجد نتائج مطابقة
            </div>
          `
      }

    </div>

  `;
}


function refreshBookingResults() {

  const bookings =
    getFilteredBookings();


  const list =
    $('#bookingResults');


  const count =
    $('#bookingCount');


  if (list) {

    list.innerHTML =

      bookings.length

        ? bookings
            .map(
              bookingCard
            )
            .join('')

        : `
          <div class="empty">
            لا توجد نتائج مطابقة
          </div>
        `;

  }


  if (count) {

    count.textContent =
      bookings.length;

  }


  bindBookingResultEvents();

}


/* =====================================================
   مسحوبات شريك محدد
===================================================== */

function partnerWithdrawals(
  partner
) {

  return (
    db.withdrawals || []
  )
    .filter(
      item =>
        item.partner ===
        partner
    )
    .sort(
      (a, b) =>
        String(
          b.date || ''
        ).localeCompare(
          String(
            a.date || ''
          )
        )
    );

}


function partnerWithdrawalTotal(
  partner
) {

  return partnerWithdrawals(
    partner
  ).reduce(
    (sum, item) =>
      sum +
      Number(
        item.amount || 0
      ),
    0
  );

}


/* =====================================================
   صفحة المصاريف
===================================================== */

function expenseGroups() {
  const groups = new Map();
  (db.expenses || []).forEach(expense => {
    const name = String(expense.item || '').trim().replace(/\s+/g, ' ') || 'مصروف بدون اسم';
    if (!groups.has(name)) {
      groups.set(name, { name, total: 0, count: 0, latestDate: '' });
    }
    const group = groups.get(name);
    group.total += Number(expense.amount || 0);
    group.count++;
    if (String(expense.date || '') > group.latestDate) {
      group.latestDate = String(expense.date || '');
    }
  });
  return [...groups.values()].sort((a, b) =>
    b.latestDate.localeCompare(a.latestDate) || a.name.localeCompare(b.name, 'ar')
  );
}

function expensesView() {
  const groups = expenseGroups();

  const abdullahTotal = partnerWithdrawalTotal('عبدالله');
  const thamerTotal = partnerWithdrawalTotal('ثامر');

  return `
    <div class="section-head">
      <div>
        <h3>المصاريف التشغيلية</h3>
        <small class="section-note">تخصم من صافي الربح</small>
      </div>
      <strong class="red">${money(totals().expenses)}</strong>
    </div>

    <div class="expense-category-list">
      ${groups.length
        ? groups.map(group => `
            <button type="button" class="expense-category-card"
              data-expense-category="${esc(encodeURIComponent(group.name))}">
              <span class="expense-category-info">
                <span class="expense-category-name">${esc(group.name)}</span>
                <span class="expense-category-meta">${group.count} ${group.count === 1 ? 'عملية' : 'عمليات'} مسجلة</span>
              </span>
              <span class="expense-category-money">
                <strong>${money(group.total)}</strong>
                <small>عرض التفاصيل وإضافة مصروف ‹</small>
              </span>
            </button>
          `).join('')
        : `<div class="empty compact-empty">لا توجد مصاريف تشغيلية. اضغط زر + لإضافة مصروف جديد.</div>`
      }
    </div>


    <div class="partners-withdrawals-section">

      <div class="partners-withdrawals-head">

        <div>

          <h3>
            مسحوبات الشركاء
          </h3>

          <small>
            لا تدخل ضمن المصاريف أو صافي الربح
          </small>

        </div>

      </div>


      <div class="partner-withdrawal-grid">


        <button
          type="button"
          class="partner-withdrawal-card"
          data-partner-history="عبدالله">

          <div class="partner-withdrawal-icon">

            <svg viewBox="0 0 24 24">

              <circle
                cx="12"
                cy="8"
                r="4"
              />

              <path
                d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7"
              />

            </svg>

          </div>


          <span class="partner-withdrawal-name">

            عبدالله

          </span>


          <strong class="partner-withdrawal-total">

            ${money(
              abdullahTotal
            )}

          </strong>


          <small class="partner-withdrawal-open">

            اضغط لعرض السجل

          </small>

        </button>


        <button
          type="button"
          class="partner-withdrawal-card"
          data-partner-history="ثامر">

          <div class="partner-withdrawal-icon">

            <svg viewBox="0 0 24 24">

              <circle
                cx="12"
                cy="8"
                r="4"
              />

              <path
                d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7"
              />

            </svg>

          </div>


          <span class="partner-withdrawal-name">

            ثامر

          </span>


          <strong class="partner-withdrawal-total">

            ${money(
              thamerTotal
            )}

          </strong>


          <small class="partner-withdrawal-open">

            اضغط لعرض السجل

          </small>

        </button>


      </div>

    </div>

  `;
}


/* =====================================================
   نافذة سجل مسحوبات الشريك
===================================================== */

function showPartnerWithdrawals(partner, year = currentHijri().year, month = 0) {
  const entries = partnerWithdrawals(partner);
  const years = [...new Set([currentHijri().year, year, ...entries.map(e=>getHijriParts(e.date).year)])].sort((a,b)=>b-a);
  openModal(`مسحوبات ${partner}`, `<div class="expense-history">
    <div class="expense-history-summary"><span>إجمالي مسحوبات ${esc(partner)}</span><strong>${money(partnerWithdrawalTotal(partner))}</strong></div>
    <div style="display:flex;align-items:center;gap:8px;font-size:12px;color:#a0adb4;margin:4px 0 8px">السنة الهجرية <details style="position:relative"><summary style="list-style:none;cursor:pointer;background:#172229;color:#e5ecef;border:1px solid #34454e;border-radius:8px;padding:5px 9px;font-size:12px;line-height:18px">${wkArabicYear(year)} هـ ▾</summary><div style="position:absolute;top:100%;right:0;z-index:50;background:#172229;border:1px solid #34454e;border-radius:8px;max-height:180px;overflow:auto;min-width:90px">${[...new Set([...getAvailableHijriYears(),...years])].sort((a,b)=>b-a).map(y=>`<button type="button" data-wk-year="${y}" style="display:block;width:100%;padding:8px;background:transparent;color:#e5ecef;border:0;font-size:13px">${wkArabicYear(y)} هـ</button>`).join('')}</div></details></div>
    <div class="expense-history-list">${Array.from({length:12},(_,i)=>{
      const rows=entries.filter(e=>{const h=getHijriParts(e.date);return h.year===year&&h.month===i+1;});
      return `<details class="expense-month" ${month===i+1?'open':''}><summary><span>${HIJRI_MONTHS[i+1]}</span><strong>${money(rows.reduce((n,e)=>n+Number(e.amount||0),0))}</strong></summary><div class="expense-month-content">${rows.map(e=>`<div class="expense-history-row"><div class="expense-history-main"><strong class="expense-history-amount">${money(e.amount)}</strong><span class="expense-history-date">${hijriWithDay(e.date)}</span><span class="expense-history-note">${esc(e.note||'مسحوب شريك')}</span></div><div class="expense-history-actions"><button class="edit-mini" data-history-edit="${esc(e.id)}">تعديل</button><button class="delete-mini" data-history-delete="${esc(e.id)}">حذف</button></div></div>`).join('')||'<span>لا توجد مسحوبات مسجلة</span>'}<button class="expense-history-add" data-partner-month-add="${i+1}">+ إضافة مسحوب</button></div></details>`;
    }).join('')}</div></div>`);
  $$('[data-wk-year]').forEach(b=>b.onclick=()=>showPartnerWithdrawals(partner,Number(b.dataset.wkYear)));
  $$('[data-partner-month-add]').forEach(b=>b.onclick=()=>openWithdrawalForm(null,partner,year,Number(b.dataset.partnerMonthAdd)));
  $$('[data-history-edit]').forEach(b=>b.onclick=()=>{const e=entries.find(x=>Number(x.id)===Number(b.dataset.historyEdit));if(e){const h=getHijriParts(e.date);openWithdrawalForm(e,partner,h.year,h.month);}});
  $$('[data-history-delete]').forEach(b=>b.onclick=()=>{const e=entries.find(x=>Number(x.id)===Number(b.dataset.historyDelete));if(e&&confirm('هل تريد حذف هذا المسحوب؟')){db.withdrawals=db.withdrawals.filter(x=>Number(x.id)!==Number(e.id));save();render();const h=getHijriParts(e.date);showPartnerWithdrawals(partner,h.year,h.month);toast('تم حذف المسحوب');}});
}
/* =====================================================
   التقارير
===================================================== */

function getAvailableHijriYears() {

  const current =
    currentHijri().year;


  const years =
    [];


  for (
    let year = 1446;
    year <= current + 5;
    year++
  ) {

    years.push(
      year
    );

  }


  return years;

}


function filterByHijriPeriod(
  items,
  month = reportMonth,
  year = reportYear
) {

  return items.filter(
    item => {

      const h =
        getHijriParts(
          item.date
        );


      const monthMatch =

        month === 'all'

        ||

        h.month ===
          Number(
            month
          );


      const yearMatch =

        year === 'all'

        ||

        h.year ===
          Number(
            year
          );


      return (
        monthMatch &&
        yearMatch
      );

    }
  );

}


function reportPeriodTitle() {

  if (
    reportMonth === 'all'
    &&
    reportYear === 'all'
  ) {

    return 'جميع الأشهر وجميع السنوات';

  }


  if (
    reportMonth === 'all'
  ) {

    return (
      `جميع أشهر سنة ${reportYear} هـ`
    );

  }


  if (
    reportYear === 'all'
  ) {

    return (
      `${HIJRI_MONTHS[
        Number(
          reportMonth
        )
      ]} - جميع السنوات`
    );

  }


  return (
    `${HIJRI_MONTHS[
      Number(
        reportMonth
      )
    ]} ${reportYear} هـ`
  );

}


/* =====================================================
   التقرير الشهري
===================================================== */

function monthlyBreakdownView() {

  if (
    reportMonth !== 'all'
    ||
    reportYear === 'all'
  ) {

    return '';

  }


  let html = `

    <div class="section-head">

      <h3>
        أشهر سنة ${reportYear} هـ
      </h3>

    </div>


    <div class="months-list">

  `;


  for (
    let month = 1;
    month <= 12;
    month++
  ) {

    const bookings =
      filterByHijriPeriod(
        db.bookings,
        String(
          month
        ),
        reportYear
      );


    const expenses =
      filterByHijriPeriod(
        db.expenses,
        String(
          month
        ),
        reportYear
      );


    const t =
      totals(
        bookings,
        expenses
      );


    html += `

      <button
        class="month-report-card"
        data-report-month="${month}">

        <div>

          <strong>
            ${HIJRI_MONTHS[month]}
          </strong>

          <small>
            ${bookings.length} حجز
          </small>

        </div>


        <div class="month-report-money">

          <span class="green">

            صافي الربح: ${money(t.paid - t.expenses)}

          </span>


          <small>

            الإجمالي: ${money(t.paid)}
            <br>
            المصاريف: ${money(t.expenses)}

          </small>

        </div>

      </button>

    `;

  }


  html += `
    </div>
  `;


  return html;

}


/* =====================================================
   صفحة التقارير
===================================================== */

function reportsView() {

  const bookings =
    filterByHijriPeriod(
      db.bookings
    );


  const expenses =
    filterByHijriPeriod(
      db.expenses
    );


  const t =
    totals(
      bookings,
      expenses
    );


  const years =
    getAvailableHijriYears();


  return `

    <div class="report-title">

      <h2>
        التقرير المالي
      </h2>


      <p>
        ${reportPeriodTitle()}
      </p>

    </div>


    <div class="report-filters">


      <label>

        الشهر الهجري

        <select id="reportMonthFilter">


          <option
            value="all"
            ${
              reportMonth === 'all'
                ? 'selected'
                : ''
            }>

            جميع الأشهر

          </option>


          ${
            HIJRI_MONTHS

              .map(
                (
                  month,
                  index
                ) => {

                  if (!index) {

                    return '';

                  }


                  return `

                    <option
                      value="${index}"
                      ${
                        String(
                          index
                        ) ===
                        String(
                          reportMonth
                        )

                          ? 'selected'
                          : ''
                      }>

                      ${month}

                    </option>

                  `;

                }
              )

              .join('')
          }

        </select>

      </label>


      <label>

        السنة الهجرية

        <select id="reportYearFilter">


          <option
            value="all"
            ${
              reportYear === 'all'
                ? 'selected'
                : ''
            }>

            جميع السنوات

          </option>


          ${
            years

              .map(
                year => `

                  <option
                    value="${year}"
                    ${
                      String(
                        year
                      ) ===
                      String(
                        reportYear
                      )

                        ? 'selected'
                        : ''
                    }>

                    ${year} هـ

                  </option>

                `
              )

              .join('')
          }

        </select>

      </label>

    </div>


    <div class="cards">

  <div class="stat-card stat-revenue">

    <div class="stat-card-top">

      <span class="label">
        إجمالي المستلم
      </span>

      <span class="dashboard-icon green-icon">
        <svg viewBox="0 0 24 24">
          <path d="M4 18L10 12L14 16L21 7"/>
          <path d="M15 7H21V13"/>
        </svg>
      </span>

    </div>

    <span class="value green">
      ${money(
        t.paid
      )}
    </span>

  </div>


  <div class="stat-card stat-expenses">

    <div class="stat-card-top">

      <span class="label">
        المصاريف
      </span>

      <span class="dashboard-icon red-icon">
        <svg viewBox="0 0 24 24">
          <rect
            x="3"
            y="6"
            width="18"
            height="14"
            rx="3"
          />
          <path d="M3 10H21"/>
          <path d="M16 15H18"/>
        </svg>
      </span>

    </div>

    <span class="value red">
      ${money(
        t.expenses
      )}
    </span>

  </div>


  <div class="stat-card stat-profit">

    <div class="stat-card-top">

      <span class="label">
        صافي الربح
      </span>

      <span class="dashboard-icon blue-icon">
        <svg viewBox="0 0 24 24">
          <path d="M4 20V13"/>
          <path d="M10 20V8"/>
          <path d="M16 20V4"/>
          <path d="M22 20H2"/>
        </svg>
      </span>

    </div>

    <span class="value blue">
      ${money(
        (t.paid - t.expenses)
      )}
    </span>

  </div>


  <div class="stat-card stat-remaining">

    <div class="stat-card-top">

      <span class="label">
        المتبقي
      </span>

      <span class="dashboard-icon gold-icon">
        <svg viewBox="0 0 24 24">
          <circle
            cx="12"
            cy="12"
            r="9"
          />
          <path d="M12 7V12L15 14"/>
        </svg>
      </span>

    </div>

    <span class="value gold">
      ${money(
        t.remaining
      )}
    </span>

  </div>

</div>

${monthlyBreakdownView()}

  `;

}


/* =====================================================
   الأجهزة
===================================================== */

function devicesView() {

  return `

    <div class="section-head">

      <h3>
        الأجهزة
      </h3>

    </div>


    ${
      db.devices

        .map(
          device => `

            <div class="device-card">

              <strong>
                ${esc(
                  device.name
                )}
              </strong>


              <small>
                الكمية:
                ${device.qty}
              </small>

            </div>

          `
        )

        .join('')
    }

  `;

}


/* =====================================================
   قائمة الفواتير
===================================================== */

function invoicesView() {

  const bookings =
    [...db.bookings]

      .sort(
        (a, b) =>
          b.date.localeCompare(
            a.date
          )
      );


  return `

    <div class="section-head">

      <h3>
        الفواتير
      </h3>

    </div>


    ${
      bookings.length

        ? bookings

            .map(
              booking => `

                <div class="invoice-row">

                  <div>

                    <strong>

                      فاتورة #${String(
                        booking.id
                      ).slice(-6)}

                    </strong>


                    <small>

                      ${esc(
                        booking.name
                      )}

                      <br>

                      ${hijriFull(
                        booking.date
                      )}

                    </small>

                  </div>


                  <button
                    class="small-btn primary"
                    data-invoice="${booking.id}">

                    عرض

                  </button>

                </div>

              `
            )

            .join('')

        : `
          <div class="empty">
            لا توجد فواتير
          </div>
        `
    }

  `;

}


/* =====================================================
   الإعدادات
===================================================== */

function settingsView() {

  return `

    <div class="section-head">

      <h3>
        الإعدادات
      </h3>

    </div>


    <div class="settings-card">

      <strong>
        نظام التاريخ
      </strong>

      <small>
        هجري - تقويم أم القرى
      </small>

    </div>


    <div class="settings-card">

      <strong>
        سنوات التقارير
      </strong>

      <small>
        من 1446 هـ
      </small>

    </div>


    <button
      id="settingsExport"
      class="submit-btn">

      تصدير نسخة احتياطية

    </button>

  `;

}


/* =====================================================
   العرض
===================================================== */

function render() {

  const titles = {

    home:
      'الرئيسية',

    bookings:
      'الحجوزات',

    expenses:
      'المصاريف',

    reports:
      'التقارير',

    devices:
      'الأجهزة',

    invoices:
      'الفواتير',

    settings:
      'الإعدادات'

  };


  const pageTitle =
    $('#pageTitle');


  if (pageTitle) {

    pageTitle.textContent =
      titles[
        currentPage
      ]
      ||
      'الرئيسية';

  }


  $$('.nav-item')

    .forEach(
      button => {

        button.classList.toggle(

          'active',

          button.dataset.page ===
            currentPage

        );

      }
    );


  const views = {

    home:
      homeView,

    bookings:
      bookingsView,

    expenses:
      expensesView,

    reports:
      reportsView,

    devices:
      devicesView,

    invoices:
      invoicesView,

    settings:
      settingsView

  };


  const main =
    $('#mainContent');


  if (main) {

    main.innerHTML =
      (
        views[
          currentPage
        ]
        ||
        homeView
      )();

  }


  bindViewEvents();

}


function go(page) {

  currentPage =
    page;


  render();

}


/* =====================================================
   أحداث الحجوزات
===================================================== */

function bindBookingResultEvents() {
  $$('[data-wk-dispatch]').forEach(button => {
    button.onclick = () => wkDispatchPreview(button.dataset.wkDispatch);
  });


  $$('[data-detail]')

    .forEach(
      button => {

        button.onclick =
          () =>
            showDetail(

              Number(
                button.dataset.detail
              )

            );

      }
    );


  $$('[data-invoice]')

    .forEach(
      button => {

        button.onclick =
          () =>
            showInvoice(

              Number(
                button.dataset.invoice
              )

            );

      }
    );

}


/* =====================================================
   أحداث الصفحة
===================================================== */

function bindViewEvents() {


  /* -------------------------
     التنقل
  ------------------------- */

  $$('[data-go]')

    .forEach(
      button => {

        button.onclick =
          () =>
            go(
              button.dataset.go
            );

      }
    );


  bindBookingResultEvents();


  /* -------------------------
     المصاريف
  ------------------------- */

  $$('[data-expense-category]').forEach(button => {
    button.onclick = () => {
      showExpenseDetails(decodeURIComponent(button.dataset.expenseCategory));
    };
  });


  /* -------------------------
     مربعات الشركاء
  ------------------------- */

  $$('[data-partner-history]')

    .forEach(
      button => {

        button.onclick =
          () => {

            const partner =
              button.dataset
                .partnerHistory;


            showPartnerWithdrawals(
              partner
            );

          };

      }
    );


  /* -------------------------
     بحث الحجوزات
  ------------------------- */

  const searchInput =
    $('#bookingSearch');


  if (searchInput) {

    searchInput.addEventListener(

      'input',

      event => {

        bookingSearch =
          event.target.value;


        refreshBookingResults();

      }

    );

  }


  /* -------------------------
     فلترة الحجوزات
  ------------------------- */

  $$('[data-booking-filter]')

    .forEach(
      button => {

        button.onclick =
          () => {

            bookingFilter =
              button.dataset
                .bookingFilter;


            render();

          };

      }
    );


  /* -------------------------
     الشهر
  ------------------------- */

  const monthFilter =
    $('#reportMonthFilter');


  if (monthFilter) {

    monthFilter.onchange =
      event => {

        reportMonth =
          event.target.value;


        render();

      };

  }


  /* -------------------------
     السنة
  ------------------------- */

  const yearFilter =
    $('#reportYearFilter');


  if (yearFilter) {

    yearFilter.onchange =
      event => {

        reportYear =
          event.target.value;


        render();

      };

  }


  /* -------------------------
     فتح تقرير شهر
  ------------------------- */

  $$('[data-report-month]')

    .forEach(
      button => {

        button.onclick =
          () => {

            reportMonth =
              button.dataset
                .reportMonth;


            render();

          };

      }
    );


  /* -------------------------
     النسخة الاحتياطية
  ------------------------- */

  const settingsExport =
    $('#settingsExport');


  if (settingsExport) {

    settingsExport.onclick =
      exportData;

  }

}


/* =====================================================
   النوافذ
===================================================== */

function openModal(
  title,
  content
) {

  const modalTitle =
    $('#modalTitle');


  const modalBody =
    $('#modalBody');


  if (modalTitle) {

    modalTitle.textContent =
      title;

  }


  if (modalBody) {

    modalBody.innerHTML =
      content;

  }


  $('#modalBackdrop')
    ?.classList
    .remove(
      'hidden'
    );


  $('#modal')
    ?.classList
    .remove(
      'hidden'
    );

}


function closeModal() {

  $('#modalBackdrop')
    ?.classList
    .add(
      'hidden'
    );


  $('#modal')
    ?.classList
    .add(
      'hidden'
    );

}
/* =====================================================
   تفاصيل الحجز
===================================================== */

function showDetail(id) {

  const booking =
    db.bookings.find(
      item =>
        Number(item.id) ===
        Number(id)
    );


  if (!booking) {
    return;
  }


  const remaining =
    Math.max(
      0,
      Number(booking.agreed || 0) -
      Number(booking.paid || 0)
    );


  openModal(
    'تفاصيل الحجز',
    `

      <div class="detail-list">

        <div>
          <span>اسم العميل</span>
          <strong>
            ${esc(booking.name)}
          </strong>
        </div>


        <div>
          <span>رقم الجوال</span>
          <strong dir="ltr">
            ${esc(booking.phone || '-')}
          </strong>
        </div>


        ${booking.nationalId ? `
        <div>
          <span>رقم الهوية / الإقامة</span>
          <strong dir="ltr">
            ${esc(booking.nationalId)}
          </strong>
        </div>
        ` : ''}


        <div>
          <span>نوع المناسبة</span>
          <strong>
            ${esc(booking.eventType || '-')}
          </strong>
        </div>


        <div>
          <span>الباقة / الأجهزة</span>
          <strong>
            ${esc(booking.device)}
          </strong>
        </div>


        <div>
          <span>الموقع</span>
          <strong>
            ${esc(booking.location)}
          </strong>
        </div>


        <div>
          <span>التاريخ</span>
          <strong>
            ${hijriWithDay(booking.date)}
          </strong>
        </div>


        <div>
          <span>المبلغ</span>
          <strong class="green">
            ${money(booking.agreed)}
          </strong>
        </div>


        <div>
          <span>الواصل</span>
          <strong class="blue">
            ${money(booking.paid)}
          </strong>
        </div>


        <div>
          <span>المتبقي</span>
          <strong class="red">
            ${money(remaining)}
          </strong>
        </div>

      </div>


      <div class="card-actions">

        <button
          id="detailInvoice"
          class="small-btn primary">

          عرض الفاتورة

        </button>


        <button
          id="editBooking"
          class="small-btn">

          تعديل

        </button>

      </div>


      <button
        id="deleteBooking"
        class="delete-full">

        حذف الحجز

      </button>

    `
  );


  $('#detailInvoice').onclick =
    () =>
      showInvoice(id);


  $('#editBooking').onclick =
    () =>
      openBookingForm(
        booking
      );


  $('#deleteBooking').onclick =
    () => {

      if (
        confirm(
          'هل تريد حذف الحجز؟'
        )
      ) {

        db.bookings =
          db.bookings.filter(
            item =>
              Number(item.id) !==
              Number(id)
          );


        save();

        closeModal();

        render();

        toast(
          'تم حذف الحجز'
        );

      }

    };

}


/* =====================================================
   نموذج الحجز
===================================================== */

function openBookingForm(
  existing = null
) {

  const booking =
    existing || {

      name: '',

      phone: '',

      nationalId: '',

      eventType: '',

      device: '',

      location: '',

      date: todayISO(),

      agreed: '',

      paid: '',

      notes: ''

    };


  const devicePackages = [

    'عدد (1) سماعة RCF ART 715-A MK5 SPEAKER 13000824 بقوة (1400) واط',

    'عدد (2) سماعة RCF ART 715-A MK5 SPEAKER 13000824 بقوة (1400) واط',

    'عدد (1) سماعة RCF ART 715-A MK5 SPEAKER 13000824 بقوة (1400) واط + ياماها ميكسر 12 قناة MG-12XU + ميكروفون صوتي ديناميكي',

    'عدد (2) سماعة RCF ART 715-A MK5 SPEAKER 13000824 بقوة (1400) واط + ياماها ميكسر 12 قناة MG-12XU + ميكروفون صوتي ديناميكي'

  ];


  const currentDevice =
    String(
      booking.device || ''
    ).trim();


  const currentPackageIndex =
    devicePackages.indexOf(
      currentDevice
    );


  const initialDeviceMode =
    currentDevice
      ? (
          currentPackageIndex === -1
            ? 'manual'
            : 'list'
        )
      : 'closed';


  openModal(

    existing
      ? 'تعديل الحجز'
      : 'حجز جديد',

    `

      <form
        id="bookingForm"
        class="form-grid">


        <label>

          اسم العميل

          <input
            name="name"
            required
            value="${esc(
              booking.name
            )}">

        </label>


        <label>

          رقم الجوال

          <input
            name="phone"
            type="tel"
            inputmode="numeric"
            autocomplete="tel"
            value="${esc(
              booking.phone || ''
            )}"
            placeholder="05xxxxxxxx">

        </label>


        <label>

          رقم الهوية / الإقامة (اختياري)

          <input
            name="nationalId"
            type="text"
            inputmode="numeric"
            maxlength="10"
            autocomplete="off"
            value="${esc(
              booking.nationalId || ''
            )}"
            placeholder="10 أرقام، ويمكن تركها فارغة">

        </label>


        <label>

          نوع المناسبة

          <input
            name="eventType"
            value="${esc(
              booking.eventType || ''
            )}"
            placeholder="مثال: زواج">

        </label>


        <label class="device-package-field">

          <span class="device-package-label-line">
            <span>
              نوع الأجهزة / الباقة
            </span>

            <span class="optional-badge">
              اختياري
            </span>
          </span>


          <div class="device-mode-tabs">

            <button
              type="button"
              id="deviceListMode"
              class="device-mode-btn ${
                initialDeviceMode === 'list'
                  ? 'active'
                  : ''
              }">
              ${
                currentPackageIndex >= 0
                  ? `الباقة ${currentPackageIndex + 1} محددة ✓`
                  : 'اختيار الباقة'
              }
            </button>


            <button
              type="button"
              id="deviceManualMode"
              class="device-mode-btn ${
                initialDeviceMode === 'manual'
                  ? 'active'
                  : ''
              }">
              كتابة يدوية
            </button>

          </div>


          <div
            id="deviceListSection"
            class="device-list-section ${
              initialDeviceMode === 'list'
                ? ''
                : 'hidden'
            }"
            style="display:${
              initialDeviceMode === 'list'
                ? 'block'
                : 'none'
            }">

            <div class="device-package-list">

              ${
                devicePackages
                  .map(
                    (
                      packageText,
                      index
                    ) => `

                      <button
                        type="button"
                        class="device-package ${
                          currentPackageIndex === index
                            ? 'selected'
                            : ''
                        }"
                        data-device-value="${esc(
                          packageText
                        )}">

                        <span class="device-package-number">
                          ${index + 1}
                        </span>

                        <span class="device-package-text">
                          ${esc(
                            packageText
                          )}
                        </span>

                      </button>

                    `
                  )
                  .join('')
              }

            </div>

          </div>


          <div
            id="deviceManualSection"
            class="device-manual-section ${
              initialDeviceMode === 'manual'
                ? ''
                : 'hidden'
            }"
            style="display:${
              initialDeviceMode === 'manual'
                ? 'block'
                : 'none'
            }">

            <input
              id="deviceManualInput"
              type="text"
              autocomplete="off"
              value="${
                initialDeviceMode === 'manual'
                  ? esc(currentDevice)
                  : ''
              }"
              placeholder="اكتب نوع الأجهزة أو تفاصيل الباقة">

          </div>


          <input
            id="deviceValue"
            name="device"
            type="hidden"
            value="${esc(
              currentDevice
            )}">

        </label>


        <label>

          الموقع

          <input
            name="location"
            required
            value="${esc(
              booking.location || ''
            )}"
            placeholder="مثال: أبها - حي العرين">

        </label>


        ${hijriDateFields(
          booking.date,
          'booking'
        )}


        <div class="form-row">


          <label>

            المبلغ المتفق عليه

            <input
              name="agreed"
              type="number"
              inputmode="decimal"
              min="0"
              required
              value="${booking.agreed}">

          </label>


          <label>

            الواصل

            <input
              name="paid"
              type="number"
              inputmode="decimal"
              min="0"
              required
              value="${booking.paid}">

          </label>


        </div>


        <label>

          ملاحظات

          <textarea
            name="notes"
            rows="3">${esc(
              booking.notes || ''
            )}</textarea>

        </label>


        <button
          type="submit"
          class="submit-btn">

          ${
            existing
              ? 'حفظ التعديلات'
              : 'إضافة الحجز'
          }

        </button>

      </form>

    `

  );


  const deviceValue =
    $('#deviceValue');

  const deviceListMode =
    $('#deviceListMode');

  const deviceManualMode =
    $('#deviceManualMode');

  const deviceListSection =
    $('#deviceListSection');

  const deviceManualSection =
    $('#deviceManualSection');

  const deviceManualInput =
    $('#deviceManualInput');


  function setDeviceMode(
    mode
  ) {

    const listMode =
      mode === 'list';

    const manualMode =
      mode === 'manual';


    deviceListMode
      ?.classList.toggle(
        'active',
        listMode
      );


    deviceManualMode
      ?.classList.toggle(
        'active',
        manualMode
      );


    deviceListSection
      ?.classList.toggle(
        'hidden',
        !listMode
      );

    if (deviceListSection) {
      deviceListSection.style.display =
        listMode ? 'block' : 'none';
    }


    deviceManualSection
      ?.classList.toggle(
        'hidden',
        !manualMode
      );

    if (deviceManualSection) {
      deviceManualSection.style.display =
        manualMode ? 'block' : 'none';
    }


    if (
      manualMode &&
      deviceManualInput &&
      deviceValue
    ) {

      if (
        !deviceManualInput.value
      ) {

        deviceManualInput.value =
          deviceValue.value || '';

      }


      setTimeout(
        () =>
          deviceManualInput.focus(),
        40
      );

    }

  }


  if (deviceListMode) {

    deviceListMode.onclick =
      () => {

        const isOpen =
          deviceListSection &&
          !deviceListSection.classList.contains(
            'hidden'
          );


        setDeviceMode(
          isOpen
            ? 'closed'
            : 'list'
        );

      };

  }


  if (deviceManualMode) {

    deviceManualMode.onclick =
      () =>
        setDeviceMode(
          'manual'
        );

  }


  $$('.device-package')
    .forEach(
      button => {

        button.onclick =
          () => {

            const value =
              String(
                button.dataset
                  .deviceValue || ''
              );


            $$('.device-package')
              .forEach(
                item =>
                  item.classList.remove(
                    'selected'
                  )
              );


            button.classList.add(
              'selected'
            );


            if (deviceValue) {

              deviceValue.value =
                value;

            }


            if (deviceManualInput) {

              deviceManualInput.value =
                value;

            }


            deviceListMode.textContent =
              `الباقة ${
                Number(
                  [...$$('.device-package')]
                    .indexOf(button)
                ) + 1
              } محددة ✓`;

            // إغلاق قائمة الباقات مباشرة بعد الاختيار
            setDeviceMode(
              'closed'
            );

          };

      }
    );


  if (
    deviceManualInput
  ) {

    deviceManualInput.oninput =
      () => {

        if (deviceValue) {

          deviceValue.value =
            deviceManualInput.value;

        }


        $$('.device-package')
          .forEach(
            item =>
              item.classList.remove(
                'selected'
              )
          );

      };

  }


  $('#bookingForm').onsubmit =
    event => {

      event.preventDefault();


      const form =
        new FormData(
          event.target
        );


      const date =
        hijriToGregorian(

          form.get(
            'booking_year'
          ),

          form.get(
            'booking_month'
          ),

          form.get(
            'booking_day'
          )

        );


      if (!date) {

        toast(
          'تعذر تحويل التاريخ الهجري'
        );

        return;

      }


      const agreed =
        Number(
          form.get('agreed') || 0
        );


      const paid =
        Number(
          form.get('paid') || 0
        );


      if (
        paid > agreed
      ) {

        toast(
          'الواصل لا يمكن أن يكون أكبر من المبلغ المتفق عليه'
        );

        return;

      }


      const nationalId = String(
        form.get('nationalId') || ''
      ).trim().replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632))
        .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776));

      if (nationalId && !/^[0-9]{10}$/.test(nationalId)) {
        toast('رقم الهوية اختياري، وإذا أُدخل يجب أن يكون 10 أرقام');
        return;
      }


      const data = {

        id:
          existing
            ? existing.id
            : Date.now(),

        name:
          String(
            form.get('name') || ''
          ).trim(),

        phone:
          String(
            form.get('phone') || ''
          ).trim(),

        nationalId,

        eventType:
          String(
            form.get('eventType') || ''
          ).trim(),

        device:
          String(
            form.get('device') || ''
          ).trim(),

        location:
          String(
            form.get('location') || ''
          ).trim(),

        date,

        agreed,

        paid,

        notes:
          String(
            form.get('notes') || ''
          ).trim()

      };


      if (existing) {

        const index =
          db.bookings.findIndex(
            item =>
              Number(item.id) ===
              Number(existing.id)
          );


        if (
          index !== -1
        ) {

          db.bookings[index] =
            data;

        }

      } else {

        db.bookings.push(
          data
        );

      }


      save();

      closeModal();

      render();


      toast(
        existing
          ? 'تم تعديل الحجز'
          : 'تم إضافة الحجز'
      );

    };

}


/* =====================================================
   نموذج المصروف
===================================================== */

function showExpenseDetails(category, selectedYear = currentHijri().year, selectedMonth = 0) {
  const name = String(category || '').trim();
  const expenses = (db.expenses || []).filter(item => String(item.item || '').trim().replace(/\s+/g, ' ') === name).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')) || Number(b.id)-Number(a.id));
  const total = expenses.reduce((sum,item)=>sum+Number(item.amount||0),0);
  const years = [...new Set([currentHijri().year, selectedYear, ...expenses.map(e=>getHijriParts(e.date).year)])].sort((a,b)=>b-a);
  const monthly = Array.from({length:12},(_,i)=>expenses.filter(e=>{const h=getHijriParts(e.date);return h.year===selectedYear && h.month===i+1;}));
  openModal(`تفاصيل ${name}`, `
    <div class="expense-history">
      <div class="expense-history-summary"><span>إجمالي مصاريف ${esc(name)}</span><strong>${money(total)}</strong></div>
      <div style="display:flex;align-items:center;gap:8px;font-size:12px;color:#a0adb4;margin:4px 0 8px">السنة الهجرية <details style="position:relative"><summary style="list-style:none;cursor:pointer;background:#172229;color:#e5ecef;border:1px solid #34454e;border-radius:8px;padding:5px 9px;font-size:12px;line-height:18px">${wkArabicYear(selectedYear)} هـ ▾</summary><div style="position:absolute;top:100%;right:0;z-index:50;background:#172229;border:1px solid #34454e;border-radius:8px;max-height:180px;overflow:auto;min-width:90px">${[...new Set([...getAvailableHijriYears(),...years])].sort((a,b)=>b-a).map(y=>`<button type="button" data-wk-year="${y}" style="display:block;width:100%;padding:8px;background:transparent;color:#e5ecef;border:0;font-size:13px">${wkArabicYear(y)} هـ</button>`).join('')}</div></details></div>
      <div class="expense-history-list">
      ${monthly.map((entries,i)=>`<details ${selectedMonth===i+1?'open':''} class="expense-month"><summary><span>${HIJRI_MONTHS[i+1]}</span><strong>${money(entries.reduce((sum,e)=>sum+Number(e.amount||0),0))}</strong></summary><div class="expense-month-content">
      ${entries.length ? entries.map(item=>`
          <div class="expense-history-row">
            <div class="expense-history-main">
              <strong class="expense-history-amount">${money(item.amount)}</strong>
              <span class="expense-history-date">${hijriWithDay(item.date)}</span>
              <span class="expense-history-note">${esc(item.note || item.item || name)}</span>
            </div>
            <div class="expense-history-actions">
              <button type="button" class="edit-mini" data-expense-detail-edit="${esc(item.id)}">تعديل</button>
              <button type="button" class="delete-mini" data-expense-detail-delete="${esc(item.id)}">حذف</button>
            </div>
          </div>
        `).join('') : '<span class="expense-history-note">لا توجد مصاريف مسجلة</span>'}
      <button type="button" class="expense-history-add" data-expense-month-add="${i+1}">+ إضافة مصروف</button></div></details>`).join('')}
      </div>
    </div>`);
  $$('[data-wk-year]').forEach(b=>b.onclick=()=>showExpenseDetails(name,Number(b.dataset.wkYear)));
  $$('[data-expense-month-add]').forEach(button=>button.onclick=()=>openExpenseForm(null,name,selectedYear,Number(button.dataset.expenseMonthAdd)));
  $$('[data-expense-detail-edit]').forEach(button=>button.onclick=()=>{const item=expenses.find(e=>Number(e.id)===Number(button.dataset.expenseDetailEdit));if(item){const h=getHijriParts(item.date);openExpenseForm(item,name,h.year,h.month);}});
  $$('[data-expense-detail-delete]').forEach(button=>button.onclick=()=>{const item=expenses.find(e=>Number(e.id)===Number(button.dataset.expenseDetailDelete));if(item){const h=getHijriParts(item.date);deleteExpense(Number(item.id),name,h.year,h.month);}});
}

function openExpenseForm(existing = null, category = '', selectedYear = 0, selectedMonth = 0) {
  const expense = existing || {
    item: category,
    amount: '',
    date: selectedMonth ? (hijriToGregorian(selectedYear, selectedMonth, 1) || todayISO()) : todayISO(),
    note: ''
  };

  // When adding from an expense category, keep that category fixed.
  const fixedCategory = Boolean(category);
  const categoryName = fixedCategory ? category : '';

  openModal(
    existing ? 'تعديل المصروف' : 'إضافة مصروف',
    `
      <form id="expenseForm" class="form-grid">
        <label>
          اسم المصروف
          <input name="item" required
            ${fixedCategory ? 'readonly class="expense-locked-name"' : ''}
            value="${esc(expense.item || categoryName)}"
            placeholder="مثال: محمد أو وقود">
        </label>

        <label>
          المبلغ
          <input name="amount" type="number" inputmode="decimal"
            min="0.01" step="0.01" required
            value="${esc(expense.amount ?? '')}">
        </label>

        ${hijriDateFields(expense.date, 'expense')}

        <label>
          بيان المصروف (اختياري)
          <input name="note" maxlength="200"
            value="${esc(expense.note || '')}"
            placeholder="مثال: مشتريات أو صيانة">
        </label>

        <button type="submit" class="submit-btn">
          ${existing ? 'حفظ التعديلات' : 'إضافة المصروف'}
        </button>
        ${fixedCategory ? '<button type="button" class="expense-history-add" id="expenseFormBack">العودة للتفاصيل</button>' : ''}
      </form>
    `
  );

  if (fixedCategory) {
    $('#expenseFormBack').onclick = () => showExpenseDetails(categoryName, selectedYear || currentHijri().year, selectedMonth);
  }

  $('#expenseForm').onsubmit = event => {
    event.preventDefault();
    const form = new FormData(event.target);
    const date = hijriToGregorian(
      form.get('expense_year'),
      form.get('expense_month'),
      form.get('expense_day')
    );

    if (!date) {
      toast('تعذر تحويل التاريخ الهجري');
      return;
    }

    const item = fixedCategory
      ? categoryName
      : String(form.get('item') || '').trim().replace(/\s+/g, ' ');
    const amount = Number(form.get('amount') || 0);

    if (!item || !Number.isFinite(amount) || amount <= 0) {
      toast('يرجى إدخال اسم المصروف ومبلغ صحيح أكبر من صفر');
      return;
    }

    const data = {
      ...(existing || {}),
      id: existing ? existing.id : Date.now(),
      item,
      amount,
      date,
      note: String(form.get('note') || '').trim()
    };

    if (existing) {
      const index = db.expenses.findIndex(entry => Number(entry.id) === Number(existing.id));
      if (index < 0) {
        toast('تعذر العثور على المصروف');
        return;
      }
      db.expenses[index] = data;
    } else {
      // Never overwrite a previous expense; every addition is a new transaction.
      while (db.expenses.some(entry => Number(entry.id) === Number(data.id))) data.id++;
      db.expenses.push(data);
    }

    save();
    closeModal();
    render();

    if (fixedCategory) {
      const h = getHijriParts(date); showExpenseDetails(categoryName, h.year, h.month);
    }

    toast(existing ? 'تم تعديل المصروف' : 'تم إضافة المصروف');
  };
}


/* =====================================================
   تعديل وحذف المصروف
===================================================== */

function editExpense(id) {

  const expense =
    db.expenses.find(
      item =>
        Number(item.id) ===
        Number(id)
    );


  if (!expense) {
    return;
  }


  openExpenseForm(
    expense
  );

}


function deleteExpense(id, category = '', selectedYear = currentHijri().year, selectedMonth = 0) {
  const expense = db.expenses.find(item => Number(item.id) === Number(id));
  if (!expense) return;

  if (!confirm(`هل تريد حذف المصروف "${expense.item}" بقيمة ${money(expense.amount)}؟`)) return;

  db.expenses = db.expenses.filter(item => Number(item.id) !== Number(id));
  save();
  render();

  if (category) {
    showExpenseDetails(category, selectedYear, selectedMonth);
  }

  toast('تم حذف المصروف');
}


/* =====================================================
   نموذج مسحوبات الشركاء
===================================================== */

function openWithdrawalForm(
  existing = null,
  selectedPartner = '', selectedYear = 0, selectedMonth = 0
) {

  const withdrawal =
    existing || {

      partner:
        selectedPartner ||
        'عبدالله',

      amount: '',

      date: selectedMonth ? (hijriToGregorian(selectedYear, selectedMonth, 1) || todayISO()) : todayISO(),

      note: ''

    };


  const partner =
    existing
      ? withdrawal.partner
      : (
          selectedPartner ||
          withdrawal.partner ||
          'عبدالله'
        );


  openModal(

    existing
      ? `تعديل مسحوب ${partner}`
      : `إضافة مسحوب لـ ${partner}`,

    `

      <form
        id="withdrawalForm"
        class="form-grid">


        <div class="withdrawal-partner-display">

          <span>
            الشريك
          </span>

          <strong>
            ${esc(partner)}
          </strong>

        </div>


        <input
          type="hidden"
          name="partner"
          value="${esc(partner)}">


        <label>

          مبلغ المسحوب

          <input
            name="amount"
            type="number"
            inputmode="decimal"
            min="0"
            step="0.01"
            required
            value="${withdrawal.amount}">

        </label>


        ${hijriDateFields(
          withdrawal.date,
          'withdrawal'
        )}


        <label>

          ملاحظة

          <textarea
            name="note"
            rows="3"
            placeholder="مثال: سحب شخصي">${esc(
              withdrawal.note || ''
            )}</textarea>

        </label>


        <div class="withdrawal-form-note">

          هذا المبلغ لا يعتبر مصروفاً
          ولا يخصم من صافي الربح.

        </div>


        <button
          type="submit"
          class="submit-btn withdrawal-submit">

          ${
            existing
              ? 'حفظ التعديلات'
              : 'إضافة المسحوب'
          }

        </button>

      </form>

    `

  );


  $('#withdrawalForm').onsubmit =
    event => {

      event.preventDefault();


      const form =
        new FormData(
          event.target
        );


      const date =
        hijriToGregorian(

          form.get(
            'withdrawal_year'
          ),

          form.get(
            'withdrawal_month'
          ),

          form.get(
            'withdrawal_day'
          )

        );


      if (!date) {

        toast(
          'تعذر تحويل التاريخ الهجري'
        );

        return;

      }


      const amount =
        Number(
          form.get('amount') || 0
        );


      if (
        amount <= 0
      ) {

        toast(
          'أدخل مبلغ المسحوب'
        );

        return;

      }


      const data = {

        id:
          existing
            ? existing.id
            : Date.now(),

        partner:
          String(
            form.get('partner') || ''
          ).trim(),

        amount,

        date,

        note:
          String(
            form.get('note') || ''
          ).trim()

      };


      if (existing) {

        const index =
          db.withdrawals.findIndex(
            item =>
              Number(item.id) ===
              Number(existing.id)
          );


        if (
          index !== -1
        ) {

          db.withdrawals[index] =
            data;

        }

      } else {

        db.withdrawals.push(
          data
        );

      }


      save();

      closeModal();

      render();
      if(selectedMonth){const h=getHijriParts(date);showPartnerWithdrawals(partner,h.year,h.month);}


      toast(
        existing
          ? 'تم تعديل المسحوب'
          : `تم إضافة مسحوب ${partner}`
      );

    };

}


/* =====================================================
   تعديل مسحوب
===================================================== */

function editWithdrawal(id) {

  const withdrawal =
    (
      db.withdrawals || []
    ).find(
      item =>
        Number(item.id) ===
        Number(id)
    );


  if (!withdrawal) {

    return;

  }


  openWithdrawalForm(
    withdrawal,
    withdrawal.partner
  );

}


/* =====================================================
   حذف مسحوب
===================================================== */

function deleteWithdrawal(id) {

  const withdrawal =
    (
      db.withdrawals || []
    ).find(
      item =>
        Number(item.id) ===
        Number(id)
    );


  if (!withdrawal) {

    return;

  }


  if (
    !confirm(
      `هل تريد حذف مسحوب ${withdrawal.partner}؟`
    )
  ) {

    return;

  }


  db.withdrawals =
    (
      db.withdrawals || []
    ).filter(
      item =>
        Number(item.id) !==
        Number(id)
    );


  save();

  render();


  toast(
    'تم حذف المسحوب'
  );

}
/* =====================================================
   تحويل الرقم إلى كلمات عربية
===================================================== */

function numberToArabicWords(number) {

  number =
    Math.floor(
      Number(number || 0)
    );


  if (number === 0) {
    return 'صفر';
  }


  const ones = [
    '',
    'واحد',
    'اثنان',
    'ثلاثة',
    'أربعة',
    'خمسة',
    'ستة',
    'سبعة',
    'ثمانية',
    'تسعة',
    'عشرة',
    'أحد عشر',
    'اثنا عشر',
    'ثلاثة عشر',
    'أربعة عشر',
    'خمسة عشر',
    'ستة عشر',
    'سبعة عشر',
    'ثمانية عشر',
    'تسعة عشر'
  ];


  const tens = [
    '',
    '',
    'عشرون',
    'ثلاثون',
    'أربعون',
    'خمسون',
    'ستون',
    'سبعون',
    'ثمانون',
    'تسعون'
  ];


  const hundreds = [
    '',
    'مائة',
    'مائتان',
    'ثلاثمائة',
    'أربعمائة',
    'خمسمائة',
    'ستمائة',
    'سبعمائة',
    'ثمانمائة',
    'تسعمائة'
  ];


  function under1000(n) {

    const parts = [];


    if (n >= 100) {

      parts.push(
        hundreds[
          Math.floor(n / 100)
        ]
      );

      n %= 100;
    }


    if (n > 0) {

      if (n < 20) {

        parts.push(
          ones[n]
        );

      } else {

        const unit =
          n % 10;

        const ten =
          Math.floor(n / 10);


        if (unit) {

          parts.push(
            `${ones[unit]} و${tens[ten]}`
          );

        } else {

          parts.push(
            tens[ten]
          );

        }

      }

    }


    return parts.join(' و');
  }


  const parts = [];


  if (number >= 1000000) {

    const millions =
      Math.floor(
        number / 1000000
      );


    parts.push(
      `${under1000(millions)} مليون`
    );


    number %=
      1000000;
  }


  if (number >= 1000) {

    const thousands =
      Math.floor(
        number / 1000
      );


    if (thousands === 1) {

      parts.push('ألف');

    } else if (thousands === 2) {

      parts.push('ألفان');

    } else {

      parts.push(
        `${under1000(thousands)} ألف`
      );

    }


    number %=
      1000;
  }


  if (number > 0) {

    parts.push(
      under1000(number)
    );

  }


  return parts.join(' و');
}


function amountInWords(amount) {

  const value =
    Math.floor(
      Number(amount || 0)
    );


  return (
    `${numberToArabicWords(value)} ريال سعودي فقط لا غير`
  );

}


/* =====================================================
   الفاتورة
===================================================== */

function showInvoice(id) {

  const booking =
    db.bookings.find(
      item =>
        Number(item.id) ===
        Number(id)
    );


  if (!booking) {
    return;
  }


  const agreed =
    Number(
      booking.agreed || 0
    );


  const paid =
    Number(
      booking.paid || 0
    );


  const remaining =
    Math.max(
      0,
      agreed - paid
    );


  const invoiceNumber =
    'INV-' +
    String(
      booking.id
    ).slice(-8);


  openModal(
    '',
    `
      <div class="invoice-preview-scroll">

        <div
          id="invoicePaper"
          class="invoice-a4">

          <div class="wc-invoice">

            <div class="wc-top-waves" aria-hidden="true">
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
            </div>


            <header class="wc-invoice-header">

              <img
                src="invoice_logo.png"
                onerror="this.onerror=null;this.src='logo.png';"
                class="wc-invoice-logo"
                alt="Winter Camp">

              <div class="wc-brand-name">
                Winter Camp
              </div>

              <div class="wc-brand-ar">
                للصوتيات والإنتاج الصوتي
              </div>

              <div class="wc-invoice-title">
                « فاتورة »
              </div>

            </header>


            <section class="wc-meta">

              <div class="wc-meta-card">

                <div class="wc-meta-icon">
                  ▣
                </div>

                <div>
                  <span class="wc-meta-label">
                    رقم الفاتورة
                  </span>

                  <strong class="wc-meta-value">
                    ${invoiceNumber}
                  </strong>
                </div>

              </div>


              <div class="wc-meta-card">

                <div class="wc-meta-icon">
                  ▦
                </div>

                <div>
                  <span class="wc-meta-label">
                    تاريخ الفاتورة
                  </span>

                  <strong class="wc-meta-value">
                    ${hijriFull(
                      booking.date
                    )}
                    <br>
                    ${dayName(
                      booking.date
                    )}
                  </strong>
                </div>

              </div>

            </section>


            <section class="wc-customer-box">

              <div class="wc-customer-tab">
                بيانات العميل
              </div>


              <div class="wc-customer-col">

                <div class="wc-data-row">
                  <span class="wc-data-label">
                    اسم العميل
                  </span>
                  <span class="wc-data-value">
                    ${esc(
                      booking.name || '-'
                    )}
                  </span>
                </div>

                <div class="wc-data-row">
                 <span class="wc-data-label">
  رقم التواصل
</span>

<span
  class="wc-data-value wc-phone-value"
  dir="ltr"
>
  ${esc(
    booking.phone || '-'
  )}
</span>
                </div>

                <div class="wc-data-row">
                  <span class="wc-data-label">
                    رقم الهوية / الإقامة
                  </span>
                  <span class="wc-data-value wc-phone-value" dir="ltr">
                    ${esc(
                      booking.nationalId || '-'
                    )}
                  </span>
                </div>

                <div class="wc-data-row">
                  <span class="wc-data-label">
                    الموقع
                  </span>
                  <span class="wc-data-value">
                    ${esc(
                      booking.location || '-'
                    )}
                  </span>
                </div>

              </div>


              <div class="wc-customer-col">

                <div class="wc-data-row">
                  <span class="wc-data-label">
                    نوع المناسبة
                  </span>
                  <span class="wc-data-value">
                    ${esc(
                      booking.eventType || '-'
                    )}
                  </span>
                </div>

                <div class="wc-data-row">
                  <span class="wc-data-label">
                    تاريخ الفعالية
                  </span>
                  <span class="wc-data-value">
                    ${hijriFull(
                      booking.date
                    )}
                  </span>
                </div>

                <div class="wc-data-row">
                  <span class="wc-data-label">
                    ملاحظات
                  </span>
                  <span class="wc-data-value">
                    ${esc(
                      booking.notes ||
                      'شكراً لثقتكم بنا'
                    )}
                  </span>
                </div>

              </div>

            </section>


            <div class="wc-section-title">
              تفاصيل المنتجات والخدمات
            </div>


            <table class="wc-products">

              <thead>
                <tr>
                  <th class="wc-small">
                    م
                  </th>
                  <th class="wc-item">
                    الصنف
                  </th>
                  <th class="wc-small">
                    الكمية
                  </th>
                  <th class="wc-money">
                    سعر الوحدة
                  </th>
                  <th class="wc-money">
                    الإجمالي
                  </th>
                </tr>
              </thead>

              <tbody>
                <tr>
                  <td>
                    1
                  </td>

                  <td class="wc-item-cell">
                    ${esc(
                      booking.device || '-'
                    )}
                  </td>

                  <td>
                    1
                  </td>

                  <td>
                    ${money(
                      agreed
                    )}
                  </td>

                  <td>
                    ${money(
                      agreed
                    )}
                  </td>
                </tr>
              </tbody>

            </table>


            <section class="wc-bottom-grid">

              <div class="wc-totals">

                <div class="wc-total-row">
                  <span>
                    المبلغ المتفق عليه
                  </span>
                  <strong>
                    ${money(
                      agreed
                    )}
                  </strong>
                </div>

                <div class="wc-total-row">
                  <span>
                    الواصل
                  </span>
                  <strong>
                    ${money(
                      paid
                    )}
                  </strong>
                </div>

                <div class="wc-total-row">
                  <span>
                    المتبقي
                  </span>
                  <strong>
                    ${money(
                      remaining
                    )}
                  </strong>
                </div>

                <div class="wc-total-row wc-grand">
                  <span>
                    المبلغ الإجمالي
                  </span>
                  <strong>
                    ${money(
                      agreed
                    )}
                  </strong>
                </div>

              </div>


              <div class="wc-summary-card">

                <div class="wc-words-label">
                  المبلغ كتابة
                </div>

                <div class="wc-words">
                  ${amountInWords(
                    agreed
                  )}
                </div>

                <img
                  src="stamp.png?v=100"
                  class="wc-stamp"
                  alt="ختم Winter Camp">

              </div>

            </section>


            <section class="wc-notes">

              <div class="wc-notes-label">
                ملاحظات إضافية
              </div>

              <div class="wc-notes-text">
                ${esc(
                  booking.notes ||
                  'نعتز بثقتكم ونسعد بخدمتكم دائماً'
                )}
              </div>

            </section>


            <footer class="wc-footer">

  <div class="wc-footer-brand">
    Winter Camp
  </div>

  <div class="wc-footer-location">
    أبها - المملكة العربية السعودية
  </div>

  <div class="wc-footer-phone">

    <svg
      class="wc-whatsapp-svg"
      viewBox="0 0 32 32"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M16 3C8.82 3 3 8.82 3 16c0 2.5.7 4.84 1.91 6.83L3 29l6.35-1.83A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3Zm0 23.64c-2.05 0-4.04-.55-5.78-1.59l-.41-.24-3.77 1.09 1.01-3.68-.27-.42A10.58 10.58 0 1 1 16 26.64Zm5.8-7.94c-.32-.16-1.88-.93-2.17-1.04-.29-.11-.5-.16-.71.16-.21.32-.82 1.04-1.01 1.25-.18.21-.37.24-.69.08-.32-.16-1.34-.49-2.56-1.57-.95-.85-1.59-1.89-1.78-2.21-.18-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.18.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.71-1.72-.98-2.36-.26-.62-.52-.54-.71-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66 0 1.57 1.15 3.09 1.31 3.3.16.21 2.26 3.45 5.48 4.84.77.33 1.36.53 1.83.68.77.24 1.47.21 2.02.13.62-.09 1.88-.77 2.15-1.51.26-.74.26-1.38.18-1.51-.08-.14-.29-.21-.61-.37Z"
      />
    </svg>

    <span>
      0573757275
    </span>

  </div>

</footer>

          </div>

        </div>

      </div>


      <div class="invoice-actions">

        <button
          id="shareInvoice"
          class="invoice-share-btn">
          مشاركة PDF
        </button>

        <button id="printInvoice">
          طباعة
        </button>

        <button id="closeInvoice">
          إغلاق
        </button>

      </div>
    `
  );


  function fitInvoicePreview() {

    const preview =
      $('.invoice-preview-scroll');

    const paper =
      $('#invoicePaper');

    const actions =
      $('.invoice-actions');

    if (!preview || !paper) {
      return;
    }

    const paperWidth =
      794;

    const paperHeight =
      1123;

    const availableWidth =
      Math.max(
        240,
        preview.clientWidth - 8
      );

    const viewportHeight =
      Math.max(
        420,
        window.innerHeight || 0
      );

    const actionsHeight =
      actions
        ? actions.offsetHeight
        : 86;

    const availableHeight =
      Math.max(
        320,
        viewportHeight -
          actionsHeight -
          190
      );

    const scale =
      Math.min(
        1,
        availableWidth / paperWidth,
        availableHeight / paperHeight
      );

    paper.style.setProperty(
      'transform',
      `translateX(-50%) scale(${scale})`,
      'important'
    );

    paper.style.setProperty(
      'transform-origin',
      'top center',
      'important'
    );

    preview.style.height =
      `${Math.ceil(
        paperHeight * scale
      )}px`;

    preview.style.maxHeight =
      `${Math.ceil(
        paperHeight * scale
      )}px`;

  }


  requestAnimationFrame(
    () => {

      fitInvoicePreview();

      setTimeout(
        fitInvoicePreview,
        80
      );

    }
  );

  window.addEventListener(
    'resize',
    fitInvoicePreview,
    { passive:true }
  );


  $('#shareInvoice').onclick =
    () =>
      shareInvoicePDF(
        booking
      );


  $('#printInvoice').onclick =
    () =>
      window.print();


  $('#closeInvoice').onclick =
    closeModal;

}


/* =====================================================
   تحميل مكتبات PDF
===================================================== */

function loadExternalScript(
  url
) {

  return new Promise(
    (
      resolve,
      reject
    ) => {

      const existing =
        [...document.scripts]
          .find(
            script =>
              script.src === url
          );


      if (existing) {

        resolve();

        return;

      }


      const script =
        document.createElement(
          'script'
        );


      script.src =
        url;


      script.onload =
        resolve;


      script.onerror =
        reject;


      document.head.appendChild(
        script
      );

    }
  );

}


async function ensurePDFLibraries() {

  if (
    !window.html2canvas
  ) {

    await loadExternalScript(
      'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'
    );

  }


  if (
    !window.jspdf
  ) {

    await loadExternalScript(
      'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
    );

  }

}


async function waitForImages(
  element
) {

  const images =
    [
      ...element.querySelectorAll(
        'img'
      )
    ];


  await Promise.all(

    images.map(
      image => {

        if (
          image.complete &&
          image.naturalWidth > 0
        ) {

          return Promise.resolve();

        }


        return new Promise(
          resolve => {

            image.onload =
              resolve;

            image.onerror =
              resolve;

          }
        );

      }
    )

  );

}


/* =====================================================
   مشاركة الفاتورة PDF
===================================================== */

async function shareInvoicePDF(
  booking
) {

  const paper =
    $('#invoicePaper');


  const button =
    $('#shareInvoice');


  if (!paper) {
    return;
  }


  const oldButtonText =
    button
      ? button.textContent
      : 'مشاركة PDF';


  let exportContainer =
    null;


  try {

    if (button) {

      button.disabled =
        true;

      button.textContent =
        'جاري تجهيز الفاتورة...';

    }


    toast(
      'جاري تجهيز الفاتورة PDF'
    );


    await ensurePDFLibraries();

    await waitForImages(
      paper
    );


    exportContainer =
      document.createElement(
        'div'
      );


    Object.assign(
      exportContainer.style,
      {

        position:
          'fixed',

        left:
          '-10000px',

        top:
          '0',

        width:
          '794px',

        height:
          '1123px',

        background:
          '#ffffff',

        zIndex:
          '-9999',

        overflow:
          'hidden'

      }
    );


    const exportPaper =
      paper.cloneNode(
        true
      );


    exportPaper.removeAttribute(
      'id'
    );


    exportPaper.style.setProperty(
      'width',
      '794px',
      'important'
    );


    exportPaper.style.setProperty(
      'height',
      '1123px',
      'important'
    );


    exportPaper.style.setProperty(
      'min-width',
      '794px',
      'important'
    );


    exportPaper.style.setProperty(
      'min-height',
      '1123px',
      'important'
    );


    exportPaper.style.setProperty(
      'max-width',
      '794px',
      'important'
    );


    exportPaper.style.setProperty(
      'max-height',
      '1123px',
      'important'
    );


    exportPaper.style.setProperty(
      'margin',
      '0',
      'important'
    );


    exportPaper.style.setProperty(
      'padding',
      '0',
      'important'
    );


    exportPaper.style.setProperty(
      'transform',
      'none',
      'important'
    );

    const exportInvoiceContent =
      exportPaper.querySelector(
        '.wc-invoice'
      );

    if (exportInvoiceContent) {

      exportInvoiceContent.style.setProperty(
        'transform',
        'none',
        'important'
      );

      exportInvoiceContent.style.setProperty(
        'transform-origin',
        'top left',
        'important'
      );

      exportInvoiceContent.style.setProperty(
        'width',
        '100%',
        'important'
      );

      exportInvoiceContent.style.setProperty(
        'height',
        '100%',
        'important'
      );

    }


    exportPaper.style.setProperty(
      'transform-origin',
      'top left',
      'important'
    );


    exportPaper.style.setProperty(
      'position',
      'relative',
      'important'
    );


    exportPaper.style.setProperty(
      'overflow',
      'hidden',
      'important'
    );


    exportPaper.style.setProperty(
      'box-shadow',
      'none',
      'important'
    );


    exportContainer.appendChild(
      exportPaper
    );


    document.body.appendChild(
      exportContainer
    );


    await waitForImages(
      exportPaper
    );


    await new Promise(
      resolve =>
        setTimeout(
          resolve,
          150
        )
    );


    const canvas =
      await window.html2canvas(
        exportPaper,
        {
          scale: 2,
          width: 794,
          height: 1123,
          windowWidth: 794,
          windowHeight: 1123,
          backgroundColor: '#ffffff',
          useCORS: true,
          allowTaint: false,
          logging: false,
          scrollX: 0,
          scrollY: 0,
          x: 0,
          y: 0
        }
      );


    const {
      jsPDF
    } =
      window.jspdf;


    const pdf =
      new jsPDF({
        orientation:
          'portrait',

        unit:
          'mm',

        format:
          'a4',

        compress:
          true
      });


    pdf.addImage(
      canvas.toDataURL(
        'image/jpeg',
        0.98
      ),
      'JPEG',
      0,
      0,
      210,
      297,
      undefined,
      'FAST'
    );


    const blob =
      pdf.output(
        'blob'
      );


    const invoiceNumber =
      String(
        booking.id
      ).slice(-8);


    const fileName =
      `WinterCamp-Invoice-${invoiceNumber}.pdf`;


    const file =
      new File(
        [blob],
        fileName,
        {
          type:
            'application/pdf'
        }
      );


    if (
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({
        files: [file]
      })
    ) {

      await navigator.share({
        files:
          [file],

        title:
          'فاتورة Winter Camp',

        text:
          `فاتورة ${booking.name || ''}`
      });


      return;
    }


    const url =
      URL.createObjectURL(
        blob
      );
          const link =
      document.createElement(
        'a'
      );


    link.href =
      url;


    link.download =
      fileName;


    document.body.appendChild(
      link
    );


    link.click();


    link.remove();


    setTimeout(
      () =>
        URL.revokeObjectURL(
          url
        ),
      2000
    );


    toast(
      'تم تجهيز الفاتورة PDF'
    );

  } catch (error) {

    console.error(
      'PDF Error:',
      error
    );


    alert(
      'تعذر تجهيز الفاتورة PDF، حاول مرة أخرى.'
    );

  } finally {

    if (
      exportContainer &&
      exportContainer.parentNode
    ) {

      exportContainer
        .parentNode
        .removeChild(
          exportContainer
        );

    }


    if (button) {

      button.disabled =
        false;


      button.textContent =
        oldButtonText;

    }

  }

}


/* =====================================================
   النسخة الاحتياطية
===================================================== */

function exportData() {

  const blob =
    new Blob(
      [
        JSON.stringify(
          db,
          null,
          2
        )
      ],
      {
        type:
          'application/json'
      }
    );


  const url =
    URL.createObjectURL(
      blob
    );


  const link =
    document.createElement(
      'a'
    );


  link.href =
    url;


  link.download =
    'wintercamp-backup.json';


  document.body.appendChild(
    link
  );


  link.click();


  link.remove();


  setTimeout(
    () =>
      URL.revokeObjectURL(
        url
      ),
    1000
  );


  toast(
    'تم تجهيز النسخة الاحتياطية'
  );

}


/* =====================================================
   إشعار
===================================================== */

function toast(message) {

  const element =
    $('#toast');


  if (!element) {
    return;
  }


  element.textContent =
    message;


  element.classList.remove(
    'hidden'
  );


  setTimeout(
    () => {

      element.classList.add(
        'hidden'
      );

    },
    1800
  );

}


/* =====================================================
   القائمة الجانبية
===================================================== */

function toggleMenu(show) {

  $('#sideSheet')
    ?.classList
    .toggle(
      'hidden',
      !show
    );


  $('#sheetBackdrop')
    ?.classList
    .toggle(
      'hidden',
      !show
    );

}


/* =====================================================
   أزرار التنقل الرئيسية
===================================================== */

$$('.nav-item')
  .forEach(
    button => {

      button.onclick =
        () =>
          go(
            button.dataset.page
          );

    }
  );


/* =====================================================
   زر الإضافة الأخضر
===================================================== */

if ($('#fabBtn')) {

  $('#fabBtn').onclick =
    () => {

      if (
        currentPage ===
        'expenses'
      ) {

        openExpenseForm();

      } else {

        openBookingForm();

      }

    };

}


/* =====================================================
   القائمة
===================================================== */

if ($('#menuBtn')) {

  $('#menuBtn').onclick =
    () =>
      toggleMenu(
        true
      );

}


if ($('#closeMenu')) {

  $('#closeMenu').onclick =
    () =>
      toggleMenu(
        false
      );

}


if ($('#sheetBackdrop')) {

  $('#sheetBackdrop').onclick =
    () =>
      toggleMenu(
        false
      );

}


/* =====================================================
   صفحات القائمة الجانبية
===================================================== */

$$('[data-sheet-page]')
  .forEach(
    button => {

      button.onclick =
        () => {

          toggleMenu(
            false
          );


          go(
            button.dataset
              .sheetPage
          );

        };

    }
  );


/* =====================================================
   إغلاق النافذة
===================================================== */

if ($('#modalClose')) {

  $('#modalClose').onclick =
    closeModal;

}


if ($('#modalBackdrop')) {

  $('#modalBackdrop').onclick =
    closeModal;

}


/* =====================================================
   النسخة الاحتياطية من القائمة
===================================================== */

if ($('#exportBtn')) {

  $('#exportBtn').onclick =
    exportData;

}


if ($('#backupBtn')) {

  $('#backupBtn').onclick =
    exportData;

}


/* =====================================================
   استيراد نسخة احتياطية
===================================================== */

if ($('#importInput')) {

  $('#importInput').onchange =
    async event => {

      const file =
        event.target.files[0];


      if (!file) {
        return;
      }


      try {

        const imported =
          JSON.parse(
            await file.text()
          );


        if (
          !Array.isArray(
            imported.bookings
          )
          ||
          !Array.isArray(
            imported.expenses
          )
        ) {

          throw new Error();

        }


        if (
          !Array.isArray(
            imported.devices
          )
        ) {

          imported.devices =
            clone(
              seed.devices
            );

        }


        if (
          !Array.isArray(
            imported.withdrawals
          )
        ) {

          imported.withdrawals =
            [];

        }


        db =
          imported;


        save();


        render();


        toggleMenu(
          false
        );


        toast(
          'تم استيراد البيانات'
        );

      } catch {

        alert(
          'ملف النسخة الاحتياطية غير صالح'
        );

      }

    };

}


/* =====================================================
   تاريخ اليوم
===================================================== */

if ($('#hijriToday')) {

  $('#hijriToday')
    .textContent =
      hijriWithDay(
        todayISO()
      );

}


/* =====================================================
   Service Worker
===================================================== */

if (
  'serviceWorker' in navigator
) {

  window.addEventListener(
    'load',
    () => {

      navigator
        .serviceWorker
        .register(
          './sw.js?v=20261202'
        )
        .catch(
          console.error
        );

    }
  );

}


/* =====================================================
   تشغيل البرنامج
===================================================== */

render();

function wkCustomerWhatsAppUrl(value) {
  let digits = String(value ?? '').replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) - (c.charCodeAt(0) >= 1776 ? 1776 : 1632))).replace(/[^0-9]/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (/^05\d{8}$/.test(digits)) digits = '966' + digits.slice(1);
  else if (/^5\d{8}$/.test(digits)) digits = '966' + digits;
  if (digits.startsWith('966') && !/^9665\d{8}$/.test(digits)) return '';
  return /^[1-9]\d{7,14}$/.test(digits) ? 'https://wa.me/' + digits : '';
}
function wkCustomerWhatsAppIcon() {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.1-.198.05-.371-.025-.52-.074-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479s1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.262.489 1.693.626.712.226 1.36.194 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347M12.04 21.5h-.004a9.87 9.87 0 0 1-5.03-1.377l-.361-.214-3.741.981.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.245c.002-5.446 4.433-9.877 9.887-9.877a9.82 9.82 0 0 1 6.987 2.898 9.82 9.82 0 0 1 2.893 6.99c-.002 5.446-4.434 9.877-9.884 9.877M20.45 3.515A11.82 11.82 0 0 0 12.04 0C5.48 0 .142 5.337.139 11.898c0 2.097.548 4.145 1.59 5.95L.04 24l6.3-1.653a11.9 11.9 0 0 0 5.695 1.45h.005c6.56 0 11.898-5.337 11.9-11.898a11.82 11.82 0 0 0-3.49-8.384"/></svg>`;
}
function wkDispatchIcons() {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m-4 4 4-4 4 4M7 10H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2"/></svg>`;
}
function wkDispatchMessage(b) {
  const clean = value => String(value ?? '').replace(/\s+/g,' ').trim() || '—';
  const phone = clean(b.phone);
  let digits = phone.replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) - (c.charCodeAt(0) >= 1776 ? 1776 : 1632))).replace(/[^0-9]/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (/^05\d{8}$/.test(digits)) digits = '966' + digits.slice(1);
  else if (/^5\d{8}$/.test(digits)) digits = '966' + digits;
  const contact = /^[1-9]\d{7,14}$/.test(digits) ? 'https://abaadicom.github.io/wintercamp-rental-app/contact.html#' + digits : '';
  const equipment = String(b.device || '').split(/\s+\+\s+|[\r\n]+/).map(s => s.trim()).filter(Boolean);
  return [
    '*WINTER CAMP*',
    '*مهمة توصيل معدات*',
    '',
    '👤 *اسم العميل:*',
    clean(b.name),
    '',
    '📅 *موعد التوصيل:*',
    clean(hijriWithDay(b.date)),
    '',
    '📍 *موقع التوصيل:*',
    clean(b.location),
    '',
    '📦 *المعدات المطلوبة:*',
    ...(equipment.length ? equipment.map(s => '• ' + s) : ['• —']),
    '',
    '📞 *رقم العميل:*',
    phone,
    ...(contact ? ['', '🔗 *للتواصل مباشرة مع العميل:*', contact] : []),
    '',
    'يرجى التنسيق مع العميل قبل التوصيل.'
  ].join('\n');
}
function wkDispatchPreview(id) {
  const b=db.bookings.find(x=>String(x.id)===String(id));
  if(!b) return;
  const message=wkDispatchMessage(b);
  openModal('نموذج رسالة واتساب للمندوب', `<div class="wk-dispatch-preview" dir="rtl">${esc(message).replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>')}</div><a class="wk-dispatch-send" id="wkDispatchSend" aria-label="إرسال عبر واتساب" title="إرسال عبر واتساب" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${esc(encodeURIComponent(message))}">${wkDispatchIcons()}</a>`);
}
(function(){
  const style=document.createElement('style');
  style.textContent=`.booking-card .booking-top>.wk-customer-contact-column{align-self:stretch;display:flex;flex-direction:column;align-items:flex-end;min-width:0}.booking-card .wk-customer-whatsapp{margin-top:auto;align-self:center;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;flex-shrink:0;color:#25d366;text-decoration:none;border-radius:12px;background:transparent;touch-action:manipulation}.booking-card .wk-customer-whatsapp svg{width:29px;height:29px;display:block}.booking-card .wk-customer-whatsapp:active{background:rgba(37,211,102,.13)}.booking-card .wk-customer-whatsapp:focus-visible{outline:2px solid #25d366;outline-offset:2px}.booking-card .card-actions:has(.wk-dispatch-btn){flex-wrap:nowrap;gap:6px}.booking-card .card-actions:has(.wk-dispatch-btn)>.small-btn{min-width:0;white-space:nowrap;font-size:clamp(10px,3.15vw,14px);padding:9px 4px;min-height:44px}.booking-card .card-actions:has(.wk-dispatch-btn)>[data-invoice]{flex:1.25 1 0;white-space:nowrap}.booking-card .card-actions:has(.wk-dispatch-btn)>.wk-dispatch-btn{flex:0 0 42px}.booking-card .card-actions .wk-dispatch-btn{flex:0 0 46px;display:inline-flex;align-items:center;justify-content:center;color:#fff;border-color:var(--green,#25d366);padding:7px;order:99}.wk-dispatch-btn svg,.wk-dispatch-send svg{width:23px;height:23px;flex-shrink:0}.wk-dispatch-btn svg{color:#fff}.wk-dispatch-preview{white-space:pre-wrap;overflow-wrap:anywhere;background:#10342d;border:1px solid #237b62;border-radius:14px;padding:16px;line-height:1.9;color:#fff}.wk-dispatch-send{display:flex;align-items:center;justify-content:center;gap:12px;background:var(--green,#25d366);color:#07130c;border-radius:12px;min-height:48px;margin:16px auto 0;width:64px;text-decoration:none}`;
  document.head.appendChild(style);
})();

function wkArabicYear(y){return String(y).replace(/[0-9]/g,d=>"٠١٢٣٤٥٦٧٨٩"[Number(d)]);}
