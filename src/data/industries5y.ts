import type { RiskLevel } from '../types';

export interface IndustryMutualFundItem {
  fundName: string;
  fundManager: string;
  amc: string;
  risk: RiskLevel;
  expectedReturn: string;
  r3: number;
  r5: number;
  ter: number;
}

export interface HighGrowthIndustry5Y {
  id: string;
  num: string;
  nameBn: string;
  nameEn: string;
  nameHi: string;
  thesisBn: string;
  thesisEn: string;
  thesisHi: string;
  outlook5Y: string;
  funds: IndustryMutualFundItem[];
}

export const NEXT_5Y_INDUSTRIES: HighGrowthIndustry5Y[] = [
  {
    id: 'digital-ai',
    num: '01',
    nameBn: 'ডিজিটাল পরিকাঠামো, ক্লাউড ও এআই',
    nameEn: 'Digital Infrastructure, Cloud & AI',
    nameHi: 'डिजिटल इन्फ्रास्ट्रक्चर, क्लाउड व एआई',
    thesisBn: 'এন্টারপ্রাইজ ক্লাউড, সাইবার সিকিউরিটি এবং ডিজিটাল রপ্তানি সেবার দ্রুত সম্প্রসারণ।',
    thesisEn: 'Expanding enterprise cloud adoption, engineering R&D, and global AI transformation services.',
    thesisHi: 'एंटरप्राइज क्लाउड, साइबर सुरक्षा और वैश्विक एआई सेवाओं में तेज़ विस्तार।',
    outlook5Y: '15% – 20% CAGR Est.',
    funds: [
      { fundName: 'Tata Digital India Fund', fundManager: 'Meeta Shetty', amc: 'Tata Mutual Fund', risk: 'Very High', expectedReturn: '17% – 21%', r3: 19.4, r5: 23.1, ter: 0.42 },
      { fundName: 'ICICI Prudential Technology Fund', fundManager: 'Vaibhav Dusad', amc: 'ICICI Prudential Mutual Fund', risk: 'Very High', expectedReturn: '16% – 20%', r3: 18.8, r5: 22.4, ter: 0.96 },
      { fundName: 'SBI Technology Opportunities Fund', fundManager: 'Vivek Gedda', amc: 'SBI Mutual Fund', risk: 'Very High', expectedReturn: '16% – 19%', r3: 18.2, r5: 21.8, ter: 0.88 },
      { fundName: 'Aditya Birla Sun Life Digital India Fund', fundManager: 'Kunal Sangoi', amc: 'Aditya Birla Sun Life Mutual Fund', risk: 'Very High', expectedReturn: '15% – 19%', r3: 18.6, r5: 22.1, ter: 0.89 },
      { fundName: 'Franklin India Technology Fund', fundManager: 'R. Janakiraman', amc: 'Franklin Templeton Mutual Fund', risk: 'Very High', expectedReturn: '16% – 20%', r3: 20.1, r5: 21.6, ter: 1.05 },
    ],
  },
  {
    id: 'bfsi-fintech',
    num: '02',
    nameBn: 'ব্যাংকিং, ফিনটেক ও আর্থিক সেবা',
    nameEn: 'Banking, Wealth Tech & Financial Services',
    nameHi: 'बैंकिंग, फिनटेक और वित्तीय सेवाएं',
    thesisBn: 'ডিজিটাল পেমেন্ট, ক্রেডিট বৃদ্ধি, বীমা ও মিউচুয়াল ফান্ড পেনিট্রেশন থেকে শক্তিশালী আয়।',
    thesisEn: 'Sustained retail credit demand, digital payments scale, and rising domestic wealth management flows.',
    thesisHi: 'डिजिटल पेमेंट, रिटेल क्रेडिट और घरेलू वेल्थ मैनेजमेंट से लगातार मजबूत आय।',
    outlook5Y: '14% – 18% CAGR Est.',
    funds: [
      { fundName: 'Nippon India Banking & Financial Services Fund', fundManager: 'Vinay Sharma', amc: 'Nippon India Mutual Fund', risk: 'High', expectedReturn: '15% – 18%', r3: 17.4, r5: 18.2, ter: 0.98 },
      { fundName: 'HDFC Banking & Financial Services Fund', fundManager: 'Anand Laddha', amc: 'HDFC Mutual Fund', risk: 'High', expectedReturn: '14% – 18%', r3: 16.8, r5: 17.6, ter: 0.81 },
      { fundName: 'SBI Banking & Financial Services Fund', fundManager: 'Milind Agrawal', amc: 'SBI Mutual Fund', risk: 'High', expectedReturn: '15% – 18%', r3: 17.9, r5: 18.5, ter: 0.74 },
      { fundName: 'ICICI Prudential Banking & Financial Services Fund', fundManager: 'Roshan Chutkey', amc: 'ICICI Prudential Mutual Fund', risk: 'High', expectedReturn: '14% – 17%', r3: 16.4, r5: 17.1, ter: 1.02 },
      { fundName: 'Sundaram Financial Services Opportunities Fund', fundManager: 'Rohit Seksaria', amc: 'Sundaram Mutual Fund', risk: 'High', expectedReturn: '14% – 18%', r3: 17.1, r5: 18.0, ter: 0.86 },
    ],
  },
  {
    id: 'clean-energy',
    num: '03',
    nameBn: 'ক্লিন এনার্জি, পাওয়ার গ্রিড ও ইভি',
    nameEn: 'Clean Energy, Power Grid & EV Ecosystem',
    nameHi: 'क्लीन एनर्जी, पावर ग्रिड और ईवी',
    thesisBn: 'নবায়নযোগ্য সৌর/বায়ু বিদ্যুৎ, গ্রিড আধুনিকীকরণ এবং ইলেকট্রিক মোবিলিটির ব্যাপক প্রসার।',
    thesisEn: 'Rapid expansion in solar capacity, high-voltage grid transmission, battery storage, and EV supply chains.',
    thesisHi: 'सौर ऊर्जा, पावर ग्रिड आधुनिकीकरण और इलेक्ट्रिक वाहन आपूर्ति श्रृंखला में तेज़ विस्तार।',
    outlook5Y: '16% – 22% CAGR Est.',
    funds: [
      { fundName: 'SBI Energy Opportunities Fund', fundManager: 'Raj Gandhi', amc: 'SBI Mutual Fund', risk: 'Very High', expectedReturn: '16% – 21%', r3: 21.2, r5: 22.8, ter: 0.68 },
      { fundName: 'Nippon India Power & Infra Fund', fundManager: 'Sanjay Doshi', amc: 'Nippon India Mutual Fund', risk: 'Very High', expectedReturn: '17% – 22%', r3: 25.6, r5: 27.4, ter: 0.95 },
      { fundName: 'Tata Resources & Energy Fund', fundManager: 'Satish Chandra Mishra', amc: 'Tata Mutual Fund', risk: 'Very High', expectedReturn: '15% – 20%', r3: 19.8, r5: 22.4, ter: 0.72 },
      { fundName: 'DSP Natural Resources & New Energy Fund', fundManager: 'Rohit Singhania', amc: 'DSP Mutual Fund', risk: 'Very High', expectedReturn: '16% – 20%', r3: 20.6, r5: 23.1, ter: 1.01 },
      { fundName: 'ICICI Prudential Energy Opportunities Fund', fundManager: 'Sankaren Naren', amc: 'ICICI Prudential Mutual Fund', risk: 'Very High', expectedReturn: '16% – 20%', r3: 20.4, r5: 21.9, ter: 0.65 },
    ],
  },
  {
    id: 'healthcare',
    num: '04',
    nameBn: 'হেলথকেয়ার, ফার্মা ও মেডিকেল টেক',
    nameEn: 'Healthcare, Pharma & MedTech',
    nameHi: 'हेल्थकेयर, फार्मा और मेडटेक',
    thesisBn: 'জেনেরিক রপ্তানি, হাসপাতাল নেটওয়ার্ক সম্প্রসারণ ও সিডিএমও গবেষণায় দীর্ঘমেয়াদী চাহিদা।',
    thesisEn: 'Domestic hospital expansion, global generics leadership, and rising contract research & diagnostics demand.',
    thesisHi: 'घरेलू अस्पताल नेटवर्क विस्तार और वैश्विक फार्मा निर्यात की मज़बूत मांग।',
    outlook5Y: '15% – 19% CAGR Est.',
    funds: [
      { fundName: 'Nippon India Pharma Fund', fundManager: 'Sailesh Raj Bhan', amc: 'Nippon India Mutual Fund', risk: 'Very High', expectedReturn: '16% – 20%', r3: 22.4, r5: 21.8, ter: 0.94 },
      { fundName: 'SBI Healthcare Opportunities Fund', fundManager: 'Tanmaya Desai', amc: 'SBI Mutual Fund', risk: 'Very High', expectedReturn: '16% – 20%', r3: 22.1, r5: 21.4, ter: 0.92 },
      { fundName: 'ICICI Prudential Pharma Healthcare & Diagnostics Fund', fundManager: 'Dharmesh Kakkad', amc: 'ICICI Prudential Mutual Fund', risk: 'Very High', expectedReturn: '16% – 19%', r3: 21.8, r5: 21.1, ter: 0.99 },
      { fundName: 'DSP Healthcare Fund', fundManager: 'Chirag Dagli', amc: 'DSP Mutual Fund', risk: 'Very High', expectedReturn: '15% – 19%', r3: 20.4, r5: 21.2, ter: 0.69 },
      { fundName: 'Tata India Pharma & Healthcare Fund', fundManager: 'Meeta Shetty', amc: 'Tata Mutual Fund', risk: 'Very High', expectedReturn: '15% – 19%', r3: 20.9, r5: 20.5, ter: 0.85 },
    ],
  },
  {
    id: 'manufacturing-defense',
    num: '05',
    nameBn: 'মেক-ইন-ইন্ডিয়া ম্যানুফ্যাকচারিং ও ডিফেন্স',
    nameEn: 'Manufacturing, Defense & Industrial Capex',
    nameHi: 'मैन्युफैक्चरिंग, डिफेंस और इंडस्ट्रियल कैपेक्स',
    thesisBn: 'দেশীয় প্রতিরক্ষা উৎপাদন, পিএলআই ইলেকট্রনিক্স এবং রেলওয়ে ক্যাপিটাল ব্যয়ের বহুবর্ষীয় চক্র।',
    thesisEn: 'Multi-year PLI manufacturing cycle, defense indigenization, electronics assembly, and railway capex.',
    thesisHi: 'स्वदेशी रक्षा उत्पादन, पीएलआई इलेक्ट्रॉनिक्स और रेलवे पूंजी निवेश से तेज़ ग्रोथ।',
    outlook5Y: '16% – 22% CAGR Est.',
    funds: [
      { fundName: 'HDFC Defence Fund', fundManager: 'Rahul Baijal', amc: 'HDFC Mutual Fund', risk: 'Very High', expectedReturn: '17% – 22%', r3: 28.6, r5: 29.5, ter: 0.72 },
      { fundName: 'ICICI Prudential Manufacturing Fund', fundManager: 'Anish Tawakley', amc: 'ICICI Prudential Mutual Fund', risk: 'Very High', expectedReturn: '16% – 21%', r3: 24.4, r5: 26.2, ter: 0.84 },
      { fundName: 'Kotak Manufacture in India Fund', fundManager: 'Harsha Upadhyaya', amc: 'Kotak Mahindra Mutual Fund', risk: 'Very High', expectedReturn: '15% – 20%', r3: 22.1, r5: 23.4, ter: 0.58 },
      { fundName: 'Motilal Oswal Nifty India Defence Index Fund', fundManager: 'Swapnil Mayekar', amc: 'Motilal Oswal Mutual Fund', risk: 'Very High', expectedReturn: '16% – 21%', r3: 26.4, r5: 27.1, ter: 0.42 },
      { fundName: 'Axis India Manufacturing Fund', fundManager: 'Shreyash Devalkar', amc: 'Axis Mutual Fund', risk: 'Very High', expectedReturn: '15% – 19%', r3: 21.2, r5: 22.6, ter: 0.59 },
    ],
  },
  {
    id: 'consumption',
    num: '06',
    nameBn: 'নগরায়ন, প্রিমিয়াম রিটেইল ও ভোগ্যপণ্য',
    nameEn: 'Urban Consumption, Retail & Travel Lifestyle',
    nameHi: 'शहरी उपभोग, रिटेल और लाइफस्टाइल',
    thesisBn: 'মাথাপিছু আয় বৃদ্ধির সাথে সংগঠিত রিটেইল, অটোমোবাইল, হসপিটালিটি ও প্রিমিয়াম ব্যয়ের প্রবৃদ্ধি।',
    thesisEn: 'Rising disposable incomes driving organized retail, autos, hospitality, QSR, and premium consumer brands.',
    thesisHi: 'बढ़ती आय के साथ संगठित रिटेल, ऑटो, हॉस्पिटैलिटी और प्रीमियम उत्पादों की मांग।',
    outlook5Y: '14% – 18% CAGR Est.',
    funds: [
      { fundName: 'Nippon India Consumption Fund', fundManager: 'Amar Kalkundrikar', amc: 'Nippon India Mutual Fund', risk: 'High', expectedReturn: '15% – 18%', r3: 20.4, r5: 22.1, ter: 0.94 },
      { fundName: 'SBI Consumption Opportunities Fund', fundManager: 'Ashutosh Bhargava', amc: 'SBI Mutual Fund', risk: 'Very High', expectedReturn: '15% – 19%', r3: 21.6, r5: 23.4, ter: 0.91 },
      { fundName: 'ICICI Prudential Bharat Consumption Fund', fundManager: 'Dharmesh Kakkad', amc: 'ICICI Prudential Mutual Fund', risk: 'High', expectedReturn: '14% – 18%', r3: 18.9, r5: 20.6, ter: 0.96 },
      { fundName: 'Mirae Asset Great Consumer Fund', fundManager: 'Ankit Jain', amc: 'Mirae Asset Mutual Fund', risk: 'High', expectedReturn: '14% – 18%', r3: 19.2, r5: 20.9, ter: 0.52 },
      { fundName: 'Tata India Consumer Fund', fundManager: 'Sonam Udasi', amc: 'Tata Mutual Fund', risk: 'High', expectedReturn: '15% – 18%', r3: 20.1, r5: 21.5, ter: 0.84 },
    ],
  },
  {
    id: 'infrastructure',
    num: '07',
    nameBn: 'রাস্তা, বন্দর, লজিস্টিকস ও পরিকাঠামো',
    nameEn: 'Infrastructure, Ports & Smart Logistics',
    nameHi: 'इन्फ्रास्ट्रक्चर, बंदरगाह और स्मार्ट लॉजिस्टिक्स',
    thesisBn: 'জাতীয় মহাসড়ক, বন্দর, মেট্রো, আবাসন এবং শিল্প লজিস্টিকস করিডোর নির্মাণে অব্যাহত সরকারি ও বেসরকারি ব্যয়।',
    thesisEn: 'Sustained expressway, port, airport, logistics park, and urban transit construction pipelines.',
    thesisHi: 'राष्ट्रीय राजमार्ग, बंदरगाह, एयरपोर्ट और लॉजिस्टिक्स पार्क निर्माण में निरंतर निवेश।',
    outlook5Y: '16% – 21% CAGR Est.',
    funds: [
      { fundName: 'Quant Infrastructure Fund', fundManager: 'Ankit Pande', amc: 'Quant Mutual Fund', risk: 'Very High', expectedReturn: '17% – 22%', r3: 23.8, r5: 28.9, ter: 0.71 },
      { fundName: 'ICICI Prudential Infrastructure Fund', fundManager: 'Ihab Dalwai', amc: 'ICICI Prudential Mutual Fund', risk: 'Very High', expectedReturn: '16% – 21%', r3: 25.4, r5: 27.6, ter: 0.94 },
      { fundName: 'HDFC Infrastructure Fund', fundManager: 'Srinivasan Ramamurthy', amc: 'HDFC Mutual Fund', risk: 'Very High', expectedReturn: '16% – 20%', r3: 24.8, r5: 26.2, ter: 0.98 },
      { fundName: 'SBI Infrastructure Fund', fundManager: 'Bhavin Vithlani', amc: 'SBI Mutual Fund', risk: 'Very High', expectedReturn: '15% – 20%', r3: 23.1, r5: 25.4, ter: 1.02 },
      { fundName: 'DSP India T.I.G.E.R. Fund', fundManager: 'Rohit Singhania', amc: 'DSP Mutual Fund', risk: 'Very High', expectedReturn: '16% – 21%', r3: 24.5, r5: 26.8, ter: 0.88 },
    ],
  },
  {
    id: 'midcap-emerging',
    num: '08',
    nameBn: 'উদীয়মান মিড ও স্মল-স্কেল শিল্প ও অটো',
    nameEn: 'Emerging Mid-Market Industries & Auto Supply',
    nameHi: 'उभरते मिड-मार्केट उद्योग और ऑटो सप्लाई',
    thesisBn: 'অটো-কম্পোনেন্ট, কেমিক্যাল, টেক্সটাইল ও স্পেশালিটি ইঞ্জিনিয়ারিং-এর পরবর্তী প্রজন্মের নেতারা।',
    thesisEn: 'Next-generation mid-market leaders across specialty chemicals, precision auto parts, and capital equipment.',
    thesisHi: 'स्पेशलिटी केमिकल्स, ऑटो-पार्ट्स और प्रिसिजन इंजीनियरिंग के उभरते लीडर्स।',
    outlook5Y: '16% – 22% CAGR Est.',
    funds: [
      { fundName: 'HDFC Mid Cap Opportunities Fund', fundManager: 'Chirag Setalvad', amc: 'HDFC Mutual Fund', risk: 'Very High', expectedReturn: '17% – 22%', r3: 23.8, r5: 26.2, ter: 0.76 },
      { fundName: 'Motilal Oswal Midcap Fund', fundManager: 'Niket Shah', amc: 'Motilal Oswal Mutual Fund', risk: 'Very High', expectedReturn: '18% – 23%', r3: 26.4, r5: 28.9, ter: 0.58 },
      { fundName: 'Kotak Emerging Equity Fund', fundManager: 'Atul Bhole', amc: 'Kotak Mahindra Mutual Fund', risk: 'Very High', expectedReturn: '16% – 21%', r3: 22.6, r5: 25.1, ter: 0.42 },
      { fundName: 'Nippon India Small Cap Fund', fundManager: 'Samir Rachh', amc: 'Nippon India Mutual Fund', risk: 'Very High', expectedReturn: '18% – 23%', r3: 26.2, r5: 30.1, ter: 0.68 },
      { fundName: 'Bandhan Small Cap Fund', fundManager: 'Manish Gunwani', amc: 'Bandhan Mutual Fund', risk: 'Very High', expectedReturn: '17% – 22%', r3: 27.6, r5: 29.8, ter: 0.42 },
    ],
  },
  {
    id: 'psu-strategic',
    num: '09',
    nameBn: 'রাষ্ট্রায়ত্ত খাত, শক্তি ও কৌশলগত উদ্যোগ',
    nameEn: 'Public Sector Enterprises & Strategic Resources',
    nameHi: 'सार्वजनिक क्षेत्र उपक्रम व ऊर्जा संसाधन',
    thesisBn: 'সুশাসন সংস্কার, অবকাঠামো অর্ডার বুক ও শক্তিশালী ডিভিডেন্ড ফলনের কারণে পিএসইউ খাতের উন্নতি।',
    thesisEn: 'Improved governance, robust order backlogs in energy & rail engineering, and steady dividend yields.',
    thesisHi: 'मजबूत ऑर्डर बुक, ऊर्जा और रेल इंजीनियरिंग में सुधार से PSU क्षेत्र में तेज़ी।',
    outlook5Y: '14% – 19% CAGR Est.',
    funds: [
      { fundName: 'SBI PSU Fund', fundManager: 'Rohit Shimpi', amc: 'SBI Mutual Fund', risk: 'Very High', expectedReturn: '15% – 20%', r3: 26.1, r5: 27.8, ter: 0.78 },
      { fundName: 'Aditya Birla Sun Life PSU Equity Fund', fundManager: 'Dhaval Gala', amc: 'Aditya Birla Sun Life Mutual Fund', risk: 'Very High', expectedReturn: '15% – 20%', r3: 26.8, r5: 28.4, ter: 0.56 },
      { fundName: 'Invesco India PSU Equity Fund', fundManager: 'Dhimant Kothari', amc: 'Invesco Mutual Fund', risk: 'Very High', expectedReturn: '15% – 19%', r3: 25.2, r5: 26.9, ter: 0.82 },
      { fundName: 'ICICI Prudential PSU Equity Fund', fundManager: 'Mittal Dekavadiya', amc: 'ICICI Prudential Mutual Fund', risk: 'Very High', expectedReturn: '14% – 19%', r3: 24.4, r5: 25.8, ter: 0.74 },
      { fundName: 'Quant PSU Fund', fundManager: 'Sanjeev Sharma', amc: 'Quant Mutual Fund', risk: 'Very High', expectedReturn: '15% – 20%', r3: 24.9, r5: 26.1, ter: 0.69 },
    ],
  },
  {
    id: 'multi-flexi-hedge',
    num: '10',
    nameBn: 'মাল্টি-সেক্টর ফ্লেক্সি, গোল্ড ও গ্লোবাল হেজ',
    nameEn: 'Multi-Sector Flexi, Gold & Global Innovation',
    nameHi: 'मल्टी-सेक्टर फ्लेक्सी, गोल्ड व ग्लोबल हेज',
    thesisBn: 'বিভিন্ন খাতে স্বয়ংক্রিয় রোটেশন, আন্তর্জাতিক টেক এবং মুদ্রাস্ফীতির বিপরীতে গোল্ড সুরক্ষা।',
    thesisEn: 'Dynamic sector rotation across market leaders blended with global innovation and bullion inflation hedging.',
    thesisHi: 'बाजार में ऑटोमैटिक सेक्टर रोटेशन, ग्लोबल टेक और महंगाई से बचाव के लिए गोल्ड का संतुलन।',
    outlook5Y: '14% – 18% CAGR Est.',
    funds: [
      { fundName: 'Parag Parikh Flexi Cap Fund', fundManager: 'Rajeev Thakkar', amc: 'PPFAS Mutual Fund', risk: 'High', expectedReturn: '15% – 19%', r3: 21.4, r5: 23.8, ter: 0.62 },
      { fundName: 'HDFC Flexi Cap Fund', fundManager: 'Roshi Jain', amc: 'HDFC Mutual Fund', risk: 'High', expectedReturn: '15% – 19%', r3: 22.1, r5: 23.6, ter: 0.74 },
      { fundName: 'Aditya Birla Sun Life Flexi Cap Fund', fundManager: 'Harish Krishnan', amc: 'Aditya Birla Sun Life Mutual Fund', risk: 'High', expectedReturn: '14% – 18%', r3: 18.6, r5: 20.1, ter: 0.85 },
      { fundName: 'Axis Gold Fund', fundManager: 'Aditya Pagaria', amc: 'Axis Mutual Fund', risk: 'Moderate', expectedReturn: '11% – 15%', r3: 17.9, r5: 15.4, ter: 0.17 },
      { fundName: 'ICICI Prudential Multi-Asset Fund', fundManager: 'Sankaren Naren', amc: 'ICICI Prudential Mutual Fund', risk: 'High', expectedReturn: '14% – 18%', r3: 18.4, r5: 21.2, ter: 0.69 },
    ],
  },
];
