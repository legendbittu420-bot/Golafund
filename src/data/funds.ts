import type { MarketPulseData, MutualFund } from '../types';
import { formatIstDateShort, getCurrentYear, getHorizonRange } from '../utils/time';

const CURRENT_YEAR = getCurrentYear();
const TODAY_SHORT = formatIstDateShort('en');
const MONTH_YEAR = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  month: 'short',
  year: 'numeric',
}).format(new Date());
const HORIZON_5Y = getHorizonRange(5);

export const LATEST_MARKET_BASELINE: MarketPulseData = {
  asOf: TODAY_SHORT,
  nifty50: '—',
  niftyChange: '—',
  sensex: '—',
  sensexChange: '—',
  gold24k: '—',
  goldChange: '—',
  silver1kg: '—',
  silverChange: '—',
  amfiAum: 'Verify on AMFI',
  headlines: [],
  nfos: [],
};

export const BASKETS = [
  {
    id: 'tax-saver',
    titleKey: 'basketTaxTitle',
    descKey: 'basketTaxDesc',
    funds: ['Mirae Asset ELSS Tax Saver Fund', 'Quant ELSS Tax Saver Fund', 'Parag Parikh ELSS Tax Saver Fund'],
  },
  {
    id: 'high-growth',
    titleKey: 'basketGrowthTitle',
    descKey: 'basketGrowthDesc',
    funds: ['Nippon India Small Cap Fund', 'HDFC Mid Cap Opportunities Fund', 'Quant Small Cap Fund'],
  },
  {
    id: 'core-stability',
    titleKey: 'basketSafetyTitle',
    descKey: 'basketSafetyDesc',
    funds: ['UTI Nifty 50 Index Fund', 'ICICI Prudential Balanced Advantage Fund', 'HDFC Corporate Bond Fund'],
  },
  {
    id: 'global-hedge',
    titleKey: 'basketGlobalTitle',
    descKey: 'basketGlobalDesc',
    funds: ['Parag Parikh Flexi Cap Fund', 'Motilal Oswal S&P 500 Index Fund', 'Nippon India Gold Savings Fund'],
  },
];

export const HIGH_GROWTH_INDUSTRIES = [
  {
    id: 'ai-digital',
    nameEn: 'AI, Cloud & Digital Infrastructure',
    nameBn: 'এআই, ক্লাউড ও ডিজিটাল পরিকাঠামো',
    nameHi: 'एआई, क्लाउड और डिजिटल इन्फ्रास्ट्रक्चर',
    outlook: `${HORIZON_5Y} · CAGR Est. 16–20%`,
    funds: ['Tata Digital India Fund', 'ICICI Prudential Technology Fund'],
  },
  {
    id: 'bfsi',
    nameEn: 'Banking, Wealth & Fintech',
    nameBn: 'ব্যাংকিং, ওয়েলথ ও ফিনটেক',
    nameHi: 'बैंकिंग, वेल्थ और फिनटेक',
    outlook: `${HORIZON_5Y} · CAGR Est. 14–17%`,
    funds: ['HDFC Banking & Financial Services Fund', 'Nippon India Banking & Financial Services Fund'],
  },
  {
    id: 'healthcare',
    nameEn: 'Healthcare, CDMO & MedTech',
    nameBn: 'হেলথকেয়ার, সিডিএমও ও মেডটেক',
    nameHi: 'हेल्थकेयर, सीडीएमओ और मेडटेक',
    outlook: `${HORIZON_5Y} · CAGR Est. 15–19%`,
    funds: ['Nippon India Pharma Fund', 'SBI Healthcare Opportunities Fund'],
  },
  {
    id: 'clean-energy',
    nameEn: 'Clean Energy, Grid & EV Ecosystem',
    nameBn: 'ক্লিন এনার্জি, পাওয়ার গ্রিড ও ইভি',
    nameHi: 'क्लीन एनर्जी, पावर ग्रिड और ईवी',
    outlook: `${HORIZON_5Y} · CAGR Est. 17–21%`,
    funds: ['Nippon India Power & Infra Fund', 'Quant Infrastructure Fund'],
  },
  {
    id: 'manufacturing',
    nameEn: 'Make in India Manufacturing & Defense',
    nameBn: 'মেক ইন ইন্ডিয়া ম্যানুফ্যাকচারিং ও ডিফেন্স',
    nameHi: 'मेक इन इंडिया मैन्युफैक्चरिंग और डिफेंस',
    outlook: `${HORIZON_5Y} · CAGR Est. 16–22%`,
    funds: ['HDFC Mid Cap Opportunities Fund', 'Kotak Emerging Equity Fund'],
  },
];

export const TOP_EXPOSURE_STOCKS = [
  { name: 'HDFC Bank Ltd.', pct: 8.6 },
  { name: 'Reliance Industries Ltd.', pct: 7.4 },
  { name: 'ICICI Bank Ltd.', pct: 6.3 },
  { name: 'Infosys Ltd.', pct: 4.9 },
  { name: 'Bharti Airtel Ltd.', pct: 4.4 },
  { name: 'Larsen & Toubro Ltd.', pct: 3.9 },
  { name: 'State Bank of India', pct: 3.4 },
  { name: 'TCS Ltd.', pct: 3.1 },
  { name: 'Axis Bank Ltd.', pct: 2.7 },
  { name: 'Sun Pharma Industries Ltd.', pct: 2.3 },
];

export const TOP_EXPOSURE_SECTORS = [
  { name: 'Financial Services', pct: 31, color: '#38bdf8' },
  { name: 'Information Technology', pct: 16, color: '#818cf8' },
  { name: 'Energy & Utilities', pct: 12, color: '#f59e0b' },
  { name: 'Healthcare & Pharma', pct: 10, color: '#10b981' },
  { name: 'Capital Goods & Auto', pct: 11, color: '#fb7185' },
  { name: 'Consumer & FMCG', pct: 9, color: '#22d3ee' },
  { name: 'Telecom & Others', pct: 11, color: '#a78bfa' },
];

export const FUNDS: MutualFund[] = [
  // LARGE CAP
  { name: 'Nippon India Large Cap Fund', amc: 'Nippon India Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.67, r1: 3.38, r3: 10.67, r5: 15.35, nav: 107.71, aumCr: 38450, amfiCode: '118632' },
  { name: 'ICICI Prudential Bluechip Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.86, r1: 0.22, r3: 9.86, r5: 12.97, nav: 126.23, aumCr: 66210, amfiCode: '120586' },
  { name: 'HDFC Top 100 Fund', amc: 'HDFC Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.94, r1: 2.61, r3: 7.88, r5: 12.85, nav: 1296.97, aumCr: 39120, amfiCode: '119018' },
  { name: 'SBI Bluechip Fund', amc: 'SBI Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.82, r1: 4.2, r3: 9.41, r5: 11.35, nav: 110.11, aumCr: 52300, amfiCode: '119598' },
  { name: 'Mirae Asset Large Cap Fund', amc: 'Mirae Asset Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.54, r1: 3.02, r3: 9.21, r5: 10.12, nav: 135.76, aumCr: 41800, amfiCode: '118825' },
  { name: 'Kotak Bluechip Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.61, r1: 2.22, r3: 9.77, r5: 11.38, nav: 694.42, aumCr: 10450, amfiCode: '120152' },
  { name: 'Canara Robeco Bluechip Equity Fund', amc: 'Canara Robeco Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.49, r1: 4.26, r3: 10.52, r5: 11.58, nav: 77.65, aumCr: 16200, amfiCode: '118269' },
  { name: 'Invesco India Largecap Fund', amc: 'Invesco Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.78, r1: 11.72, r3: 13.76, r5: 13.41, nav: 94.7, aumCr: 1560, amfiCode: '120392' },
  { name: 'Bandhan Large Cap Fund', amc: 'Bandhan Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.85, r1: 7.66, r3: 12.26, r5: 12.61, nav: 98.39, aumCr: 1940, amfiCode: '118479' },
  { name: 'Quant Large Cap Fund', amc: 'Quant Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.76, r1: 4.1, r3: 9.31, r5: 9.31, nav: 16.57, aumCr: 2890, amfiCode: '150440' },
  { name: 'Axis Bluechip Fund', amc: 'Axis Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.68, r1: 6.83, r3: 9.62, r5: 8.49, nav: 75.75, aumCr: 34200, amfiCode: '120465' },
  { name: 'Aditya Birla Sun Life Frontline Equity Fund', amc: 'Aditya Birla Sun Life Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.96, r1: 1.57, r3: 9.22, r5: 11.23, nav: 609.66, aumCr: 30100, amfiCode: '119528' },
  { name: 'DSP Top 100 Equity Fund', amc: 'DSP Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.92, r1: 2.09, r3: 10.57, r5: 12.47, nav: 540, aumCr: 4850, amfiCode: '119250' },
  { name: 'Tata Large Cap Fund', amc: 'Tata Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.95, r1: 4.08, r3: 9.29, r5: 11.58, nav: 622.57, aumCr: 2740, amfiCode: '119160' },
  { name: 'Franklin India Bluechip Fund', amc: 'Franklin Templeton Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.98, r1: 4.84, r3: 10.48, r5: 10.58, nav: 1230.54, aumCr: 8120, amfiCode: '118531' },
  { name: 'Edelweiss Large Cap Fund', amc: 'Edelweiss Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.74, r1: 5.16, r3: 10.16, r5: 12.5, nav: 104.45, aumCr: 1390, amfiCode: '118617' },

  // INDEX
  { name: 'UTI Nifty 50 Index Fund', amc: 'UTI Mutual Fund', cat: 'Index', risk: 'High', ter: 0.18, r1: 0.2, r3: 7.2, r5: 9.63, nav: 180.76, aumCr: 21500, amfiCode: '120716' },
  { name: 'HDFC Index Fund Nifty 50 Plan', amc: 'HDFC Mutual Fund', cat: 'Index', risk: 'High', ter: 0.2, r1: 0.12, r3: 7.13, r5: 9.58, nav: 251.18, aumCr: 19400, amfiCode: '119063' },
  { name: 'ICICI Prudential Nifty 50 Index Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Index', risk: 'High', ter: 0.18, r1: 0.18, r3: 7.15, r5: 9.58, nav: 271.69, aumCr: 13200, amfiCode: '120620' },
  { name: 'SBI Nifty Index Fund', amc: 'SBI Mutual Fund', cat: 'Index', risk: 'High', ter: 0.2, r1: 0.14, r3: 7.14, r5: 9.59, nav: 240.14, aumCr: 10800, amfiCode: '119827' },
  { name: 'Navi Nifty 50 Index Fund', amc: 'Navi Mutual Fund', cat: 'Index', risk: 'High', ter: 0.06, r1: 0.31, r3: 7.26, r5: 9.67, nav: 16.97, aumCr: 2950, amfiCode: '149039' },
  { name: 'UTI Nifty Next 50 Index Fund', amc: 'UTI Mutual Fund', cat: 'Index', risk: 'High', ter: 0.34, r1: 7.6, r3: 12.23, r5: 12.53, nav: 27.08, aumCr: 5820, amfiCode: '143341' },
  { name: 'ICICI Prudential Nifty Next 50 Index Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Index', risk: 'High', ter: 0.31, r1: 7.38, r3: 11.99, r5: 12.38, nav: 67.76, aumCr: 6410, amfiCode: '120684' },
  { name: 'Motilal Oswal Nifty Midcap 150 Index Fund', amc: 'Motilal Oswal Mutual Fund', cat: 'Index', risk: 'Very High', ter: 0.3, r1: 4.5, r3: 10.82, r5: 15.46, nav: 41.29, aumCr: 3120, amfiCode: '147622' },

  // MID CAP
  { name: 'HDFC Mid Cap Opportunities Fund', amc: 'HDFC Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.76, r1: 5.55, r3: 13.38, r5: 19.54, nav: 234.3, aumCr: 79400, amfiCode: '118989' },
  { name: 'Motilal Oswal Midcap Fund', amc: 'Motilal Oswal Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.58, r1: 7, r3: 14.78, r5: 20.14, nav: 122.04, aumCr: 28600, amfiCode: '127042' },
  { name: 'Kotak Emerging Equity Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.42, r1: 6.64, r3: 13.69, r5: 15.93, nav: 166.36, aumCr: 54100, amfiCode: '119775' },
  { name: 'Nippon India Growth Fund', amc: 'Nippon India Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.78, r1: 9.22, r3: 13.39, r5: 18.41, nav: 4985.41, aumCr: 36800, amfiCode: '118668' },
  { name: 'Axis Midcap Fund', amc: 'Axis Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.54, r1: 14.76, r3: 15.44, r5: 14.34, nav: 149.81, aumCr: 31200, amfiCode: '120505' },
  { name: 'SBI Magnum Midcap Fund', amc: 'SBI Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.81, r1: 2.74, r3: 7.42, r5: 12.36, nav: 266.88, aumCr: 22900, amfiCode: '119716' },
  { name: 'Quant Mid Cap Fund', amc: 'Quant Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.64, r1: 4.34, r3: 6.48, r5: 14.6, nav: 244.46, aumCr: 9400, amfiCode: '120841' },
  { name: 'Mirae Asset Midcap Fund', amc: 'Mirae Asset Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.59, r1: 7.98, r3: 12.74, r5: 15.63, nav: 43.82, aumCr: 17500, amfiCode: '147445' },
  { name: 'Edelweiss Mid Cap Fund', amc: 'Edelweiss Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.41, r1: 7.03, r3: 15.92, r5: 18.34, nav: 128.65, aumCr: 9850, amfiCode: '140228' },
  { name: 'DSP Midcap Fund', amc: 'DSP Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.75, r1: 4.74, r3: 10.12, r5: 12.46, nav: 172.67, aumCr: 19600, amfiCode: '119071' },
  { name: 'Invesco India Midcap Fund', amc: 'Invesco Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.62, r1: 19.01, r3: 22.99, r5: 21.21, nav: 261.19, aumCr: 6780, amfiCode: '120403' },
  { name: 'WhiteOak Capital Mid Cap Fund', amc: 'WhiteOak Capital Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.52, r1: 14.02, r3: 17.79, r5: 17.79, nav: 23.83, aumCr: 3420, amfiCode: '150584' },

  // SMALL CAP
  { name: 'Nippon India Small Cap Fund', amc: 'Nippon India Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.68, r1: 12.03, r3: 10.87, r5: 17.83, nav: 206.46, aumCr: 64500, amfiCode: '118778' },
  { name: 'Quant Small Cap Fund', amc: 'Quant Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.64, r1: 13.85, r3: 11.57, r5: 18.25, nav: 309.5, aumCr: 29800, amfiCode: '120828' },
  { name: 'HDFC Small Cap Fund', amc: 'HDFC Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.72, r1: -0.34, r3: 6.71, r5: 13.82, nav: 155.97, aumCr: 35600, amfiCode: '130503' },
  { name: 'SBI Small Cap Fund', amc: 'SBI Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.69, r1: 11.81, r3: 9.6, r5: 13.18, nav: 212.49, aumCr: 34900, amfiCode: '125497' },
  { name: 'Tata Small Cap Fund', amc: 'Tata Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.34, r1: 2.08, r3: 6.2, r5: 13.07, nav: 41.97, aumCr: 10900, amfiCode: '145206' },
  { name: 'Kotak Small Cap Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.49, r1: 11.89, r3: 9.28, r5: 11.96, nav: 326.08, aumCr: 18400, amfiCode: '120164' },
  { name: 'Axis Small Cap Fund', amc: 'Axis Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.53, r1: 16.25, r3: 13.12, r5: 15.91, nav: 139.35, aumCr: 25200, amfiCode: '125354' },
  { name: 'Bandhan Small Cap Fund', amc: 'Bandhan Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.42, r1: 12.81, r3: 17.95, r5: 20.26, nav: 56.7, aumCr: 10800, amfiCode: '147946' },
  { name: 'DSP Small Cap Fund', amc: 'DSP Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.79, r1: 17.49, r3: 13.33, r5: 16.48, nav: 250.3, aumCr: 16900, amfiCode: '119212' },
  { name: 'Franklin India Smaller Companies Fund', amc: 'Franklin Templeton Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.91, r1: 7.95, r3: 7.32, r5: 15.35, nav: 199.54, aumCr: 14200, amfiCode: '118525' },
  { name: 'Canara Robeco Small Cap Fund', amc: 'Canara Robeco Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.47, r1: 7.47, r3: 8.65, r5: 13.58, nav: 44.93, aumCr: 13100, amfiCode: '146130' },

  // FLEXI CAP
  { name: 'Parag Parikh Flexi Cap Fund', amc: 'PPFAS Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.62, r1: 2.49, r3: 11.49, r5: 12.51, nav: 96.44, aumCr: 92400, amfiCode: '122639' },
  { name: 'HDFC Flexi Cap Fund', amc: 'HDFC Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.74, r1: 9.75, r3: 15.23, r5: 19.15, nav: 2465.44, aumCr: 71300, amfiCode: '118955' },
  { name: 'JM Flexicap Fund', amc: 'JM Financial Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.56, r1: 9.59, r3: 12.01, r5: 16.82, nav: 120.22, aumCr: 5920, amfiCode: '120492' },
  { name: 'Kotak Flexicap Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.61, r1: 5.1, r3: 10.93, r5: 12.78, nav: 102.01, aumCr: 53400, amfiCode: '120166' },
  { name: 'SBI Flexicap Fund', amc: 'SBI Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.84, r1: 3.76, r3: 8.36, r5: 9.99, nav: 129.81, aumCr: 23800, amfiCode: '119718' },
  { name: 'Quant Flexi Cap Fund', amc: 'Quant Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.61, r1: 8.6, r3: 10.47, r5: 14.78, nav: 119.34, aumCr: 7650, amfiCode: '120843' },
  { name: 'UTI Flexi Cap Fund', amc: 'UTI Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.88, r1: 7.24, r3: 8.34, r5: 6.33, nav: 370.01, aumCr: 27400, amfiCode: '120662' },
  { name: 'Mirae Asset Flexi Cap Fund', amc: 'Mirae Asset Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.58, r1: 7.07, r3: 11.78, r5: 11.78, nav: 18.09, aumCr: 3120, amfiCode: '151412' },
  { name: 'DSP Flexi Cap Fund', amc: 'DSP Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.72, r1: 5.49, r3: 10.06, r5: 11.72, nav: 122.51, aumCr: 12400, amfiCode: '119076' },
  { name: 'Franklin India Flexi Cap Fund', amc: 'Franklin Templeton Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.91, r1: 2.59, r3: 9.71, r5: 13.14, nav: 1893.38, aumCr: 18900, amfiCode: '118535' },

  // ELSS
  { name: 'Mirae Asset ELSS Tax Saver Fund', amc: 'Mirae Asset Mutual Fund', cat: 'ELSS', risk: 'High', ter: 0.56, r1: 5.38, r3: 11.21, r5: 12.42, nav: 60.07, aumCr: 26800, amfiCode: '135781' },
  { name: 'Quant ELSS Tax Saver Fund', amc: 'Quant Mutual Fund', cat: 'ELSS', risk: 'Very High', ter: 0.59, r1: 11.95, r3: 10.96, r5: 15.25, nav: 471.82, aumCr: 11400, amfiCode: '120847' },
  { name: 'Parag Parikh ELSS Tax Saver Fund', amc: 'PPFAS Mutual Fund', cat: 'ELSS', risk: 'High', ter: 0.62, r1: -2.19, r3: 8.04, r5: 11.99, nav: 33.53, aumCr: 5400, amfiCode: '147481' },
  { name: 'SBI Long Term Equity Fund', amc: 'SBI Mutual Fund', cat: 'ELSS', risk: 'High', ter: 0.92, r1: 0.34, r3: 11.55, r5: 16.07, nav: 484.43, aumCr: 29400, amfiCode: '119723' },
  { name: 'HDFC ELSS Tax Saver', amc: 'HDFC Mutual Fund', cat: 'ELSS', risk: 'High', ter: 1.04, r1: 2.14, r3: 11.36, r5: 15.85, nav: 1595.25, aumCr: 17200, amfiCode: '119060' },
  { name: 'DSP ELSS Tax Saver Fund', amc: 'DSP Mutual Fund', cat: 'ELSS', risk: 'High', ter: 0.74, r1: 3.83, r3: 11.92, r5: 14.33, nav: 165.48, aumCr: 17800, amfiCode: '119242' },
  { name: 'Kotak ELSS Tax Saver Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'ELSS', risk: 'High', ter: 0.64, r1: 8.44, r3: 11.17, r5: 13.48, nav: 148.13, aumCr: 6600, amfiCode: '119773' },
  { name: 'Axis ELSS Tax Saver Fund', amc: 'Axis Mutual Fund', cat: 'ELSS', risk: 'High', ter: 0.77, r1: 9.64, r3: 10.95, r5: 8.51, nav: 119.84, aumCr: 37800, amfiCode: '120503' },
  { name: 'Canara Robeco ELSS Tax Saver', amc: 'Canara Robeco Mutual Fund', cat: 'ELSS', risk: 'High', ter: 0.58, r1: 7.64, r3: 10.71, r5: 11.78, nav: 214.51, aumCr: 9200, amfiCode: '118285' },

  // HYBRID
  { name: 'ICICI Prudential Balanced Advantage Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Hybrid', risk: 'Moderate', ter: 0.85, r1: 6.58, r3: 10.78, r5: 11.65, nav: 91.9, aumCr: 64200, amfiCode: '120377' },
  { name: 'HDFC Balanced Advantage Fund', amc: 'HDFC Mutual Fund', cat: 'Hybrid', risk: 'Moderate', ter: 0.78, r1: 2.96, r3: 9.27, r5: 15.42, nav: 590.31, aumCr: 98500, amfiCode: '118968' },
  { name: 'ICICI Prudential Multi-Asset Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Hybrid', risk: 'High', ter: 0.69, r1: 0.68, r3: 0.68, r5: 0.68, nav: 10.04, aumCr: 55400, amfiCode: '154449' },
  { name: 'SBI Equity Hybrid Fund', amc: 'SBI Mutual Fund', cat: 'Hybrid', risk: 'High', ter: 0.75, r1: 5.88, r3: 11.36, r5: 10.95, nav: 361.36, aumCr: 76100, amfiCode: '119609' },
  { name: 'Kotak Equity Hybrid Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'Hybrid', risk: 'High', ter: 0.45, r1: 7.5, r3: 11.51, r5: 12.67, nav: 48.75, aumCr: 7450, amfiCode: '119767' },
  { name: 'Quant Multi Asset Fund', amc: 'Quant Mutual Fund', cat: 'Hybrid', risk: 'High', ter: 0.62, r1: -0.04, r3: 9.21, r5: 9.52, nav: 37.01, aumCr: 3490, amfiCode: '117608' },
  { name: 'Edelweiss Balanced Advantage Fund', amc: 'Edelweiss Mutual Fund', cat: 'Hybrid', risk: 'Moderate', ter: 0.51, r1: 8.72, r3: 10.39, r5: 10.9, nav: 64.63, aumCr: 12900, amfiCode: '118615' },
  { name: 'Mirae Asset Aggressive Hybrid Fund', amc: 'Mirae Asset Mutual Fund', cat: 'Hybrid', risk: 'High', ter: 0.43, r1: 7.44, r3: 11.11, r5: 11.52, nav: 41.65, aumCr: 9400, amfiCode: '134813' },

  // DEBT & LIQUID & ARBITRAGE
  { name: 'HDFC Corporate Bond Fund', amc: 'HDFC Mutual Fund', cat: 'Debt', risk: 'Low', ter: 0.36, r1: 3.68, r3: 6.65, r5: 6.11, nav: 35.34, aumCr: 34500, amfiCode: '118987' },
  { name: 'ICICI Prudential Corporate Bond Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Debt', risk: 'Low', ter: 0.34, r1: 4.84, r3: 7.08, r5: 6.69, nav: 33.77, aumCr: 31200, amfiCode: '120692' },
  { name: 'SBI Magnum Gilt Fund', amc: 'SBI Mutual Fund', cat: 'Debt', risk: 'Moderate', ter: 0.46, r1: 5.61, r3: 6.63, r5: 6.54, nav: 74.24, aumCr: 10900, amfiCode: '119707' },
  { name: 'Kotak Corporate Bond Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'Debt', risk: 'Low', ter: 0.32, r1: 4.4, r3: 7.04, r5: 6.42, nav: 4233.44, aumCr: 15800, amfiCode: '133791' },
  { name: 'HDFC Short Term Debt Fund', amc: 'HDFC Mutual Fund', cat: 'Debt', risk: 'Low', ter: 0.38, r1: 4.67, r3: 7.1, r5: 6.51, nav: 35.63, aumCr: 15200, amfiCode: '119016' },
  { name: 'Nippon India Corporate Bond Fund', amc: 'Nippon India Mutual Fund', cat: 'Debt', risk: 'Low', ter: 0.37, r1: 4.53, r3: 7.15, r5: 6.7, nav: 67.65, aumCr: 6100, amfiCode: '118814' },
  { name: 'HDFC Liquid Fund', amc: 'HDFC Mutual Fund', cat: 'Liquid', risk: 'Low', ter: 0.2, r1: 6.61, r3: 6.88, r5: 6.48, nav: 5669.38, aumCr: 74200, amfiCode: '119091' },
  { name: 'ICICI Prudential Liquid Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Liquid', risk: 'Low', ter: 0.21, r1: 6.6, r3: 6.89, r5: 6.49, nav: 427.24, aumCr: 58900, amfiCode: '120197' },
  { name: 'SBI Liquid Fund', amc: 'SBI Mutual Fund', cat: 'Liquid', risk: 'Low', ter: 0.19, r1: 6.62, r3: 6.86, r5: 6.47, nav: 4513.85, aumCr: 72100, amfiCode: '119800' },
  { name: 'Kotak Arbitrage Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'Arbitrage', risk: 'Low', ter: 0.42, r1: 6.66, r3: 7.41, r5: 7.03, nav: 43.94, aumCr: 59400, amfiCode: '119771' },
  { name: 'Invesco India Arbitrage Fund', amc: 'Invesco Mutual Fund', cat: 'Arbitrage', risk: 'Low', ter: 0.4, r1: 6.75, r3: 7.41, r5: 7.19, nav: 37.93, aumCr: 21800, amfiCode: '120401' },
  { name: 'HDFC Arbitrage Fund', amc: 'HDFC Mutual Fund', cat: 'Arbitrage', risk: 'Low', ter: 0.44, r1: 6.4, r3: 7.45, r5: 6.52, nav: 33.77, aumCr: 18400, amfiCode: '118931' },

  // GOLD
  { name: 'Nippon India Gold Savings Fund', amc: 'Nippon India Mutual Fund', cat: 'Gold', risk: 'Moderate', ter: 0.39, r1: -6.42, r3: 25.06, r5: 19.42, nav: 49.65, aumCr: 2850, amfiCode: '118663' },
  { name: 'HDFC Gold Fund', amc: 'HDFC Mutual Fund', cat: 'Gold', risk: 'Moderate', ter: 0.18, r1: -6.28, r3: 25.14, r5: 19.57, nav: 38.87, aumCr: 3120, amfiCode: '119132' },
  { name: 'SBI Gold Fund', amc: 'SBI Mutual Fund', cat: 'Gold', risk: 'Moderate', ter: 0.1, r1: -6.17, r3: 25.32, r5: 19.71, nav: 38.06, aumCr: 2740, amfiCode: '119788' },
  { name: 'ICICI Prudential Regular Gold Savings Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Gold', risk: 'Moderate', ter: 0.12, r1: -6.13, r3: 25.35, r5: 19.63, nav: 39.92, aumCr: 2190, amfiCode: '120685' },
  { name: 'Kotak Gold Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'Gold', risk: 'Moderate', ter: 0.22, r1: -6.19, r3: 25.19, r5: 19.29, nav: 50.33, aumCr: 2450, amfiCode: '119781' },

  // SECTORAL / THEMATIC
  { name: 'ICICI Prudential Technology Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.96, r1: -9.38, r3: 4.04, r5: 3.39, nav: 210.87, aumCr: 14800, amfiCode: '120594' },
  { name: 'Tata Digital India Fund', amc: 'Tata Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.42, r1: -11.56, r3: 2.15, r5: 3.3, nav: 50.44, aumCr: 13200, amfiCode: '135800' },
  { name: 'Nippon India Pharma Fund', amc: 'Nippon India Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.94, r1: 24.43, r3: 19.2, r5: 17.47, nav: 705.25, aumCr: 9400, amfiCode: '118759' },
  { name: 'SBI Healthcare Opportunities Fund', amc: 'SBI Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.92, r1: 42.54, r3: 26.86, r5: 23.47, nav: 688.85, aumCr: 3920, amfiCode: '119783' },
  { name: 'HDFC Banking & Financial Services Fund', amc: 'HDFC Mutual Fund', cat: 'Sectoral', risk: 'High', ter: 0.81, r1: 6.67, r3: 11.14, r5: 14.77, nav: 20.24, aumCr: 4300, amfiCode: '148986' },
  { name: 'Nippon India Banking & Financial Services Fund', amc: 'Nippon India Mutual Fund', cat: 'Sectoral', risk: 'High', ter: 0.98, r1: 5.25, r3: 10.74, r5: 15.68, nav: 750.63, aumCr: 6850, amfiCode: '118589' },
  { name: 'Quant Infrastructure Fund', amc: 'Quant Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.71, r1: 2.67, r3: 8.21, r5: 14.57, nav: 42.33, aumCr: 4120, amfiCode: '120833' },
  { name: 'Nippon India Power & Infra Fund', amc: 'Nippon India Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.95, r1: 8.74, r3: 11.82, r5: 19.88, nav: 402.75, aumCr: 8250, amfiCode: '118763' },
  { name: 'SBI PSU Fund', amc: 'SBI Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.78, r1: 5.5, r3: 14.34, r5: 23.89, nav: 38.3, aumCr: 5340, amfiCode: '119732' },

  // INTERNATIONAL
  { name: 'Motilal Oswal S&P 500 Index Fund', amc: 'Motilal Oswal Mutual Fund', cat: 'International', risk: 'Very High', ter: 0.58, r1: 9.57, r3: 19.29, r5: 13.79, nav: 30.67, aumCr: 4250, amfiCode: '148381' },
  { name: 'Motilal Oswal Nasdaq 100 FOF', amc: 'Motilal Oswal Mutual Fund', cat: 'International', risk: 'Very High', ter: 0.18, r1: 24.26, r3: 28.78, r5: 19.49, nav: 61.48, aumCr: 6180, amfiCode: '145552' },
  { name: 'ICICI Prudential US Bluechip Equity Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'International', risk: 'Very High', ter: 1.15, r1: 9.32, r3: 12.93, r5: 12, nav: 88.66, aumCr: 3740, amfiCode: '120186' },
  { name: 'Edelweiss US Technology Equity FOF', amc: 'Edelweiss Mutual Fund', cat: 'International', risk: 'Very High', ter: 0.79, r1: 0.57, r3: 17.95, r5: 11.43, nav: 34.25, aumCr: 3120, amfiCode: '148063' },
  { name: 'Franklin India Feeder US Opportunities Fund', amc: 'Franklin Templeton Mutual Fund', cat: 'International', risk: 'Very High', ter: 0.62, r1: 6.7, r3: 15.06, r5: 8.25, nav: 95.96, aumCr: 4190, amfiCode: '118551' },

  // VALUE & DIVIDEND YIELD
  { name: 'ICICI Prudential Value Discovery Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Value', risk: 'High', ter: 0.99, r1: -1.38, r3: 11.06, r5: 15.98, nav: 536.67, aumCr: 53600, amfiCode: '120323' },
  { name: 'SBI Contra Fund', amc: 'SBI Mutual Fund', cat: 'Value', risk: 'Very High', ter: 0.62, r1: -1.49, r3: 8.19, r5: 15.08, nav: 423.28, aumCr: 44800, amfiCode: '119835' },
  { name: 'Nippon India Value Fund', amc: 'Nippon India Mutual Fund', cat: 'Value', risk: 'High', ter: 1.02, r1: -1.94, r3: 8.64, r5: 14.21, nav: 247.26, aumCr: 9120, amfiCode: '118784' },
  { name: 'Templeton India Value Fund', amc: 'Franklin Templeton Mutual Fund', cat: 'Value', risk: 'High', ter: 0.98, r1: -2.13, r3: 7.66, r5: 14.16, nav: 804.42, aumCr: 2490, amfiCode: '118494' },
  { name: 'ICICI Prudential Dividend Yield Equity Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Dividend Yield', risk: 'High', ter: 0.66, r1: 0.56, r3: 11.8, r5: 17.25, nav: 61.13, aumCr: 5640, amfiCode: '129312' },
  { name: 'SBI Dividend Yield Fund', amc: 'SBI Mutual Fund', cat: 'Dividend Yield', risk: 'High', ter: 0.85, r1: 6.04, r3: 9.8, r5: 9.8, nav: 16.82, aumCr: 9800, amfiCode: '151478' },
  { name: 'HDFC Dividend Yield Fund', amc: 'HDFC Mutual Fund', cat: 'Dividend Yield', risk: 'High', ter: 0.64, r1: 4.43, r3: 8.66, r5: 14.49, nav: 27.95, aumCr: 6950, amfiCode: '148609' },

  // ADDITIONAL POPULAR INDIAN MUTUAL FUNDS (2026)
  { name: 'Zerodha Nifty LargeMidcap 250 Index Fund', amc: 'Zerodha Fund House', cat: 'Index', risk: 'Very High', ter: 0.26, r1: 3.55, r3: 9.83, r5: 9.83, nav: 14.73, aumCr: 8420, amfiCode: '152156' },
  { name: 'Bajaj Finserv Flexi Cap Fund', amc: 'Bajaj Finserv Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.48, r1: 14.09, r3: 16.22, r5: 16.22, nav: 17.38, aumCr: 4850, amfiCode: '151895' },
  { name: 'WhiteOak Capital Flexi Cap Fund', amc: 'WhiteOak Capital Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.45, r1: 9.08, r3: 13.36, r5: 13.36, nav: 20.21, aumCr: 5190, amfiCode: '150346' },
  { name: 'Helios Flexi Cap Fund', amc: 'Helios Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.52, r1: 13.2, r3: 16.27, r5: 16.27, nav: 17.33, aumCr: 3240, amfiCode: '152135' },
  { name: 'Quant Active Fund (Multi Cap)', amc: 'Quant Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.62, r1: 8.65, r3: 6.33, r5: 11.16, nav: 720.28, aumCr: 11200, amfiCode: '120823' },
  { name: 'Nippon India Multi Cap Fund', amc: 'Nippon India Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.76, r1: 3.88, r3: 11.26, r5: 17.21, nav: 339.68, aumCr: 42100, amfiCode: '118650' },
  { name: 'ICICI Prudential India Opportunities Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Value', risk: 'Very High', ter: 0.59, r1: 1.87, r3: 12.65, r5: 19.11, nav: 41.5, aumCr: 28400, amfiCode: '145897' },
  { name: 'HDFC Defence Fund', amc: 'HDFC Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.72, r1: 43.16, r3: 29.65, r5: 29.65, nav: 32.84, aumCr: 5940, amfiCode: '151750' },
  { name: 'SBI Energy Opportunities Fund', amc: 'SBI Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.68, r1: 1.98, r3: 2.47, r5: 2.47, nav: 10.8, aumCr: 10800, amfiCode: '152417' },
  { name: 'Motilal Oswal Nifty India Defence Index Fund', amc: 'Motilal Oswal Mutual Fund', cat: 'Index', risk: 'Very High', ter: 0.42, r1: 32.16, r3: 7.37, r5: 7.37, nav: 12.78, aumCr: 3680, amfiCode: '152712' },
  { name: 'UTI Nifty200 Momentum 30 Index Fund', amc: 'UTI Mutual Fund', cat: 'Index', risk: 'Very High', ter: 0.44, r1: -1.44, r3: 4.06, r5: 8.94, nav: 21.11, aumCr: 7420, amfiCode: '148703' },
  { name: 'Nippon India Nifty Smallcap 250 Index Fund', amc: 'Nippon India Mutual Fund', cat: 'Index', risk: 'Very High', ter: 0.35, r1: 11.5, r3: 8.99, r5: 13.58, nav: 35.8, aumCr: 2840, amfiCode: '148519' },
  { name: 'PGIM India Midcap Opportunities Fund', amc: 'PGIM India Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.49, r1: 8.76, r3: 10.09, r5: 11.03, nav: 79.62, aumCr: 11400, amfiCode: '125307' },
  { name: 'Sundaram Mid Cap Fund', amc: 'Sundaram Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.89, r1: 5.84, r3: 13.58, r5: 17.28, nav: 1633.35, aumCr: 12900, amfiCode: '119581' },
  { name: 'HSBC Small Cap Fund', amc: 'HSBC Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.68, r1: 39.1, r3: 14.23, r5: 14.23, nav: 12.78, aumCr: 17400, amfiCode: '120077' },
  { name: 'Mahindra Manulife Small Cap Fund', amc: 'Mahindra Manulife Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.44, r1: 20.68, r3: 15.52, r5: 15.52, nav: 24.09, aumCr: 5840, amfiCode: '150915' },
  { name: 'Union Small Cap Fund', amc: 'Union Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.88, r1: 31.46, r3: 15.36, r5: 18.08, nav: 69.61, aumCr: 1780, amfiCode: '129649' },
  { name: 'Baroda BNP Paribas Large Cap Fund', amc: 'Baroda BNP Paribas Mutual Fund', cat: 'Large Cap', risk: 'High', ter: 0.86, r1: 6.33, r3: 11.13, r5: 11.13, nav: 276.32, aumCr: 2650, amfiCode: '150187' },
  { name: 'Tata Balanced Advantage Fund', amc: 'Tata Mutual Fund', cat: 'Hybrid', risk: 'Moderate', ter: 0.48, r1: 2.08, r3: 7.04, r5: 9.4, nav: 23.69, aumCr: 10600, amfiCode: '146010' },
  { name: 'Kotak Multi Asset Allocation Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'Hybrid', risk: 'High', ter: 0.42, r1: 8.83, r3: 9.97, r5: 9.97, nav: 18.07, aumCr: 8450, amfiCode: '120160' },
  { name: 'Nippon India Multi Asset Allocation Fund', amc: 'Nippon India Mutual Fund', cat: 'Hybrid', risk: 'High', ter: 0.39, r1: 5.87, r3: 15.3, r5: 15.03, nav: 26.81, aumCr: 5420, amfiCode: '148457' },
  { name: 'Parag Parikh Conservative Hybrid Fund', amc: 'PPFAS Mutual Fund', cat: 'Hybrid', risk: 'Moderate', ter: 0.33, r1: 4.32, r3: 8.28, r5: 9.13, nav: 16.22, aumCr: 2890, amfiCode: '148958' },
  { name: 'ICICI Prudential Silver ETF FOF', amc: 'ICICI Prudential Mutual Fund', cat: 'Gold', risk: 'Very High', ter: 0.16, r1: -26.22, r3: 24.69, r5: 24.69, nav: 22.76, aumCr: 1920, amfiCode: '149775' },
  { name: 'Nippon India Silver ETF FOF', amc: 'Nippon India Mutual Fund', cat: 'Gold', risk: 'Very High', ter: 0.18, r1: -26.49, r3: 24.57, r5: 24.57, nav: 22.68, aumCr: 1640, amfiCode: '149760' },
  { name: 'Tata Nifty 50 Index Fund', amc: 'Tata Mutual Fund', cat: 'Index', risk: 'High', ter: 0.24, r1: 7.47, r3: 5.51, r5: 5.51, nav: 10.74, aumCr: 1240, amfiCode: '153858' },
  { name: 'Kotak Nifty Next 50 Index Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'Index', risk: 'High', ter: 0.32, r1: 7.67, r3: 12.27, r5: 12.68, nav: 21.38, aumCr: 1580, amfiCode: '148745' },
  { name: 'DSP Nifty 50 Equal Weight Index Fund', amc: 'DSP Mutual Fund', cat: 'Index', risk: 'High', ter: 0.39, r1: 4.45, r3: 9.7, r5: 13.24, nav: 28.45, aumCr: 2140, amfiCode: '141877' },
  { name: 'SBI Magnum Children Benefit Fund', amc: 'SBI Mutual Fund', cat: 'Hybrid', risk: 'Very High', ter: 0.84, r1: 13.66, r3: 19.03, r5: 18.82, nav: 54, aumCr: 3420, amfiCode: '148490' },
  { name: 'HDFC Children Gift Fund', amc: 'HDFC Mutual Fund', cat: 'Hybrid', risk: 'High', ter: 0.79, r1: 1.79, r3: 7.14, r5: 11.12, nav: 335.09, aumCr: 10200, amfiCode: '119066' },
  { name: 'Bandhan Sterling Value Fund', amc: 'Bandhan Mutual Fund', cat: 'Value', risk: 'Very High', ter: 0.69, r1: 3.08, r3: 9.46, r5: 13.47, nav: 177.3, aumCr: 10450, amfiCode: '118481' },
  { name: 'Axis Gold Fund', amc: 'Axis Mutual Fund', cat: 'Gold', risk: 'Moderate', ter: 0.17, r1: -6.36, r3: 24.99, r5: 19.51, nav: 39.3, aumCr: 1480, amfiCode: '120473' },
  { name: 'Aditya Birla Sun Life Flexi Cap Fund', amc: 'Aditya Birla Sun Life Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.85, r1: 9.54, r3: 13.74, r5: 13.65, nav: 2293.91, aumCr: 23400, amfiCode: '120564' },
  { name: 'Aditya Birla Sun Life Midcap Fund', amc: 'Aditya Birla Sun Life Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.94, r1: 7.85, r3: 12.05, r5: 13.73, nav: 953.91, aumCr: 6250, amfiCode: '119620' },
  { name: 'Aditya Birla Sun Life Small Cap Fund', amc: 'Aditya Birla Sun Life Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.91, r1: 22.95, r3: 13.39, r5: 14.66, nav: 117.88, aumCr: 5420, amfiCode: '119556' },
  { name: 'Aditya Birla Sun Life ELSS Tax Saver Fund', amc: 'Aditya Birla Sun Life Mutual Fund', cat: 'ELSS', risk: 'High', ter: 0.96, r1: 4.55, r3: 10.77, r5: 10.15, nav: 72.72, aumCr: 16800, amfiCode: '119544' },
  { name: 'Aditya Birla Sun Life PSU Equity Fund', amc: 'Aditya Birla Sun Life Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.56, r1: 10.35, r3: 12.35, r5: 23.86, nav: 40.75, aumCr: 5980, amfiCode: '147844' },
  { name: 'Aditya Birla Sun Life Digital India Fund', amc: 'Aditya Birla Sun Life Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.89, r1: -7.61, r3: 1.93, r5: 4.01, nav: 185.39, aumCr: 5240, amfiCode: '120539' },
  { name: 'Aditya Birla Sun Life Gold Fund', amc: 'Aditya Birla Sun Life Mutual Fund', cat: 'Gold', risk: 'Moderate', ter: 0.21, r1: -6.04, r3: 25.32, r5: 19.54, nav: 37.57, aumCr: 620, amfiCode: '120546' },
  { name: 'Axis Flexi Cap Fund', amc: 'Axis Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.72, r1: 14.52, r3: 13.38, r5: 10.56, nav: 33.46, aumCr: 13200, amfiCode: '141925' },
  { name: 'Axis Growth Opportunities Fund', amc: 'Axis Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.54, r1: 5.95, r3: 4.04, r5: 4.04, nav: 10.52, aumCr: 14600, amfiCode: '153624' },
  { name: 'Axis Focused Fund', amc: 'Axis Mutual Fund', cat: 'Large Cap', risk: 'Very High', ter: 0.78, r1: 10.18, r3: 9.93, r5: 6.44, nav: 69.08, aumCr: 13800, amfiCode: '120468' },
  { name: 'Mirae Asset Large & Midcap Fund', amc: 'Mirae Asset Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.56, r1: 5.89, r3: 10.73, r5: 12.1, nav: 185.59, aumCr: 39400, amfiCode: '118834' },
  { name: 'Invesco India Contra Fund', amc: 'Invesco Mutual Fund', cat: 'Value', risk: 'Very High', ter: 0.58, r1: 6.81, r3: 13.47, r5: 15.11, nav: 171.27, aumCr: 18900, amfiCode: '120348' },
  { name: 'Canara Robeco Flexi Cap Fund', amc: 'Canara Robeco Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.54, r1: 7.29, r3: 11.32, r5: 11.67, nav: 417.12, aumCr: 13700, amfiCode: '118275' },
  { name: 'Tata Flexi Cap Fund', amc: 'Tata Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.65, r1: -1.07, r3: 7.62, r5: 10.12, nav: 27.22, aumCr: 3120, amfiCode: '144546' },
  { name: 'Bandhan Flexi Cap Fund', amc: 'Bandhan Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.89, r1: 4.54, r3: 10.31, r5: 10.98, nav: 244.39, aumCr: 7450, amfiCode: '118424' },
  { name: 'Edelweiss Flexi Cap Fund', amc: 'Edelweiss Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.49, r1: 5.09, r3: 12.5, r5: 14.26, nav: 47.87, aumCr: 2640, amfiCode: '140353' },
  { name: 'Motilal Oswal Large and Midcap Fund', amc: 'Motilal Oswal Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.54, r1: 16.01, r3: 17.89, r5: 19.4, nav: 41.41, aumCr: 8420, amfiCode: '147704' },
  { name: 'Union Flexi Cap Fund', amc: 'Union Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.78, r1: 10.84, r3: 10.77, r5: 12.2, nav: 63.73, aumCr: 2340, amfiCode: '119292' },
  { name: 'PGIM India Flexi Cap Fund', amc: 'PGIM India Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.48, r1: 10, r3: 10.97, r5: 9.98, nav: 47.12, aumCr: 6180, amfiCode: '133839' },
  { name: 'UTI Mid Cap Fund', amc: 'UTI Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.84, r1: 5.19, r3: 9.52, r5: 12.02, nav: 352.28, aumCr: 12400, amfiCode: '120726' },
  { name: 'Tata Mid Cap Growth Fund', amc: 'Tata Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.68, r1: 7.32, r3: 12.13, r5: 15.78, nav: 544.26, aumCr: 4820, amfiCode: '119178' },
  { name: 'Franklin India Prima Fund', amc: 'Franklin Templeton Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.92, r1: 2.62, r3: 11.62, r5: 14.53, nav: 3192.99, aumCr: 12600, amfiCode: '118533' },
  { name: 'LIC MF Flexi Cap Fund', amc: 'LIC Mutual Fund', cat: 'Flexi Cap', risk: 'High', ter: 0.98, r1: 12.97, r3: 11.26, r5: 12.21, nav: 125.1, aumCr: 1120, amfiCode: '120264' },
  { name: 'HSBC Value Fund', amc: 'HSBC Mutual Fund', cat: 'Value', risk: 'Very High', ter: 0.79, r1: 4.42, r3: 11.84, r5: 11.84, nav: 131.16, aumCr: 13900, amfiCode: '151113' },
  { name: 'Groww Nifty Total Market Index Fund', amc: 'Groww Mutual Fund', cat: 'Index', risk: 'Very High', ter: 0.25, r1: 2.98, r3: 8.38, r5: 8.38, nav: 14.45, aumCr: 1420, amfiCode: '152092' },
  { name: 'PPFAS Liquid Fund', amc: 'PPFAS Mutual Fund', cat: 'Liquid', risk: 'Low', ter: 0.16, r1: 6.6, r3: 6.67, r5: 6.24, nav: 1596.45, aumCr: 3420, amfiCode: '143269' },
  { name: 'Quantum Gold Savings Fund', amc: 'Quantum Mutual Fund', cat: 'Gold', risk: 'Moderate', ter: 0.15, r1: -6.17, r3: 25.39, r5: 19.67, nav: 47.71, aumCr: 280, amfiCode: '115132' },
  { name: 'Kotak Nifty 50 Index Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'Index', risk: 'High', ter: 0.21, r1: 0.29, r3: 7.15, r5: 9.58, nav: 17.08, aumCr: 1840, amfiCode: '148978' },
  { name: 'Motilal Oswal Flexi Cap Fund', amc: 'Motilal Oswal Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.85, r1: 8.92, r3: 15.06, r5: 15.08, nav: 73.32, aumCr: 12900, amfiCode: '129046' },
  { name: 'Motilal Oswal Small Cap Fund', amc: 'Motilal Oswal Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.56, r1: 27.03, r3: 21.44, r5: 21.44, nav: 17.95, aumCr: 4320, amfiCode: '152237' },
  { name: 'ICICI Prudential Large & Mid Cap Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.78, r1: -1.27, r3: 11.08, r5: 15.32, nav: 1142.15, aumCr: 19400, amfiCode: '120596' },
  { name: 'HDFC Large and Mid Cap Fund', amc: 'HDFC Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.84, r1: 4.67, r3: 10.27, r5: 15.22, nav: 379, aumCr: 24800, amfiCode: '130498' },
  { name: 'SBI Large & Midcap Fund', amc: 'SBI Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.73, r1: 2.1, r3: 10.65, r5: 13.38, nav: 710.99, aumCr: 30200, amfiCode: '119721' },
  { name: 'Kotak Equity Opportunities Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.51, r1: 5.98, r3: 12.37, r5: 15.22, nav: 424.5, aumCr: 26400, amfiCode: '120158' },
  { name: 'Canara Robeco Emerging Equities Fund', amc: 'Canara Robeco Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.55, r1: 8.56, r3: 11.77, r5: 12.07, nav: 312.82, aumCr: 24900, amfiCode: '118278' },
  { name: 'Bandhan Core Equity Fund', amc: 'Bandhan Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.68, r1: 6.59, r3: 14.63, r5: 17.8, nav: 171.61, aumCr: 7650, amfiCode: '118419' },
  { name: 'Quant Momentum Fund', amc: 'Quant Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.54, r1: 0.42, r3: 10.24, r5: 10.24, nav: 14.67, aumCr: 2340, amfiCode: '152189' },
  { name: 'Quant Manufacturing Fund', amc: 'Quant Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.58, r1: 11.7, r3: 10.31, r5: 10.31, nav: 16.38, aumCr: 1120, amfiCode: '151916' },
  { name: 'HDFC Manufacturing Fund', amc: 'HDFC Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.64, r1: 14.14, r3: 9.07, r5: 9.07, nav: 12.65, aumCr: 12900, amfiCode: '152600' },
  { name: 'ICICI Prudential Bharat 22 FOF', amc: 'ICICI Prudential Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.12, r1: 2.12, r3: 9.72, r5: 21.37, nav: 34.38, aumCr: 2480, amfiCode: '143903' },
  { name: 'SBI Balanced Advantage Fund', amc: 'SBI Mutual Fund', cat: 'Hybrid', risk: 'Moderate', ter: 0.72, r1: 1.94, r3: 9.11, r5: 10.84, nav: 16.98, aumCr: 34600, amfiCode: '149134' },
  { name: 'Axis Multi Asset Allocation Fund', amc: 'Axis Mutual Fund', cat: 'Hybrid', risk: 'High', ter: 0.69, r1: 6.21, r3: 12.87, r5: 9.58, nav: 53.81, aumCr: 1490, amfiCode: '120524' },
  { name: 'HDFC Multi-Asset Fund', amc: 'HDFC Mutual Fund', cat: 'Hybrid', risk: 'High', ter: 0.71, r1: 4.74, r3: 11.6, r5: 13.41, nav: 21.18, aumCr: 4120, amfiCode: '148903' },
  { name: 'SBI Silver ETF Fund of Fund', amc: 'SBI Mutual Fund', cat: 'Gold', risk: 'Very High', ter: 0.22, r1: -25.64, r3: 21.5, r5: 21.5, nav: 15.92, aumCr: 840, amfiCode: '152735' },
  { name: 'HDFC Silver ETF Fund of Fund', amc: 'HDFC Mutual Fund', cat: 'Gold', risk: 'Very High', ter: 0.19, r1: -26.34, r3: 24.59, r5: 24.59, nav: 24.61, aumCr: 1180, amfiCode: '150737' },
  { name: 'Kotak Silver ETF Fund of Fund', amc: 'Kotak Mahindra Mutual Fund', cat: 'Gold', risk: 'Very High', ter: 0.2, r1: -25.45, r3: 24.99, r5: 24.99, nav: 19.96, aumCr: 620, amfiCode: '151603' },
  { name: 'Axis Silver Fund of Fund', amc: 'Axis Mutual Fund', cat: 'Gold', risk: 'Very High', ter: 0.21, r1: -20.03, r3: -20.03, r5: -20.03, nav: 8.13, aumCr: 410, amfiCode: '154078' },
  { name: 'Mirae Asset Gold ETF Fund of Fund', amc: 'Mirae Asset Mutual Fund', cat: 'Gold', risk: 'Moderate', ter: 0.15, r1: -6.06, r3: 23.46, r5: 23.46, nav: 15.74, aumCr: 580, amfiCode: '153007' },
  { name: 'Nippon India Nifty 50 Index Fund', amc: 'Nippon India Mutual Fund', cat: 'Index', risk: 'High', ter: 0.2, r1: 0.29, r3: 7.25, r5: 9.64, nav: 47.43, aumCr: 2450, amfiCode: '118741' },
  { name: 'HDFC Nifty Next 50 Index Fund', amc: 'HDFC Mutual Fund', cat: 'Index', risk: 'Very High', ter: 0.3, r1: 7.47, r3: 11.97, r5: 12.29, nav: 17.24, aumCr: 1780, amfiCode: '149288' },
  { name: 'Motilal Oswal Nifty 500 Index Fund', amc: 'Motilal Oswal Mutual Fund', cat: 'Index', risk: 'Very High', ter: 0.38, r1: 3.06, r3: 8.61, r5: 11.14, nav: 28.12, aumCr: 2640, amfiCode: '147625' },
  { name: 'DSP Nifty Next 50 Index Fund', amc: 'DSP Mutual Fund', cat: 'Index', risk: 'Very High', ter: 0.29, r1: 7.57, r3: 12.17, r5: 12.57, nav: 28.91, aumCr: 1090, amfiCode: '146381' },
  { name: '360 ONE Focused Equity Fund', amc: '360 ONE Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.78, r1: 10.28, r3: 10.51, r5: 12.48, nav: 58.96, aumCr: 7420, amfiCode: '131580' },
  { name: 'Old Bridge Focused Equity Fund', amc: 'Old Bridge Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.89, r1: 13.11, r3: 12.48, r5: 12.48, nav: 14.07, aumCr: 1240, amfiCode: '152358' },
  { name: 'Bajaj Finserv Large and Mid Cap Fund', amc: 'Bajaj Finserv Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.54, r1: 5.53, r3: 10.97, r5: 10.97, nav: 13.4, aumCr: 1850, amfiCode: '152408' },
  { name: 'Bank of India Small Cap Fund', amc: 'Bank of India Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.52, r1: 30.85, r3: 16.31, r5: 18.54, nav: 64.77, aumCr: 1740, amfiCode: '145678' },
  { name: 'Invesco India Smallcap Fund', amc: 'Invesco Mutual Fund', cat: 'Small Cap', risk: 'Very High', ter: 0.42, r1: 29.29, r3: 21.05, r5: 21.82, nav: 59.5, aumCr: 6280, amfiCode: '145137' },
  { name: 'Baroda BNP Paribas Multi Cap Fund', amc: 'Baroda BNP Paribas Mutual Fund', cat: 'Flexi Cap', risk: 'Very High', ter: 0.88, r1: 6.99, r3: 11.7, r5: 13.17, nav: 344.26, aumCr: 2840, amfiCode: '119354' },
  { name: 'HSBC Midcap Fund', amc: 'HSBC Mutual Fund', cat: 'Mid Cap', risk: 'Very High', ter: 0.72, r1: -3.03, r3: -3.46, r5: -3.46, nav: 9.61, aumCr: 11800, amfiCode: '149154' },
  { name: 'Tata Ethical Fund', amc: 'Tata Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.79, r1: -3.43, r3: 3.69, r5: 6.91, nav: 427.92, aumCr: 3420, amfiCode: '119172' },
  { name: 'DSP Healthcare Fund', amc: 'DSP Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.76, r1: 29.31, r3: 21.13, r5: 19.1, nav: 55.62, aumCr: 3120, amfiCode: '145454' },
  { name: 'DSP Natural Resources & New Energy Fund', amc: 'DSP Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.94, r1: 8.16, r3: 13.92, r5: 15.99, nav: 116.32, aumCr: 1240, amfiCode: '119028' },
  { name: 'ICICI Prudential Commodities Fund', amc: 'ICICI Prudential Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.91, r1: 1.98, r3: 9.02, r5: 14.31, nav: 47.93, aumCr: 2680, amfiCode: '147662' },
  { name: 'Tata Resources & Energy Fund', amc: 'Tata Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.72, r1: 5.56, r3: 10.31, r5: 12.36, nav: 55.82, aumCr: 1120, amfiCode: '135813' },
  { name: 'SBI Technology Opportunities Fund', amc: 'SBI Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.88, r1: -8.96, r3: 7.01, r5: 6.75, nav: 239.2, aumCr: 4820, amfiCode: '120578' },
  { name: 'Franklin India Technology Fund', amc: 'Franklin Templeton Mutual Fund', cat: 'Sectoral', risk: 'Very High', ter: 0.95, r1: -9.81, r3: 5.33, r5: 7.72, nav: 540.33, aumCr: 1960, amfiCode: '118537' },
];

const LOCAL_QUERY_ALIASES: Record<string, string[]> = {
  absl: ['aditya', 'birla', 'sun', 'life'],
  birla: ['aditya', 'birla'],
  ppfas: ['parag', 'parikh'],
  pru: ['prudential'],
  icicipru: ['icici', 'prudential'],
  boi: ['bank', 'india'],
  bnp: ['baroda', 'bnp', 'paribas'],
  idfc: ['bandhan'],
  midcap: ['mid', 'cap'],
  smallcap: ['small', 'cap'],
  largecap: ['large', 'cap'],
  flexicap: ['flexi', 'cap'],
  multicap: ['multi', 'cap'],
  taxsaver: ['tax', 'saver'],
};

export function matchesFundQuery(query: string, ...fields: string[]): boolean {
  const clean = query
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[-_/.,()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return true;

  const rawTokens = clean.split(/\s+/).filter(Boolean);
  const tokens: string[] = [];
  for (const tok of rawTokens) {
    if (LOCAL_QUERY_ALIASES[tok]) {
      tokens.push(...LOCAL_QUERY_ALIASES[tok]);
    } else {
      tokens.push(tok);
    }
  }

  const hay = fields
    .join(' ')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[-_/.,()]+/g, ' ')
    .replace(/\s+/g, ' ');
  const compactHay = hay.replace(/\s+/g, '');

  return tokens.every((tk) => hay.includes(tk) || compactHay.includes(tk));
}



