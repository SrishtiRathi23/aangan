import type { MohallaIssue, Tone } from '#lib/schemas/api.ts';

/** Hand-written Mohalla copy used when Gemini is off, slow or returns something invalid. */
export interface MohallaCopy {
  opening: Record<Tone, string>;
  closing: string;
  issues: Record<MohallaIssue, { ask: string; title: string; body: string; checklist: string[] }>;
}

export const MOHALLA_EN: MohallaCopy = {
  opening: {
    polite: 'Namaste neighbours. With the air this bad, a small request for all our families.',
    firm: 'Dear residents, the air in our area is at harmful levels and we need to act together.'
  },
  closing: 'Thank you. Our children and elders breathe this air every day.',
  issues: {
    leaf_burning: {
      ask: 'Please do not burn dry leaves. The smoke stays at street level and enters every home. Leaves make good compost instead.',
      title: 'Please do not burn leaves',
      body: 'Burning leaves releases thick smoke at the height where children walk and elders sit. Please collect leaves in the compost pit near the park instead. Burning of leaves can be reported to your municipal complaint helpline or the CPCB Sameer app.',
      checklist: [
        'Set up a compost pit near the park',
        'Give gardeners a leaf-collection day',
        'Put up this notice at both gates',
        'Share the helpline number in the group',
        'Check the compost pit every Sunday'
      ]
    },
    garbage_burning: {
      ask: 'Please do not burn garbage, even small piles. Plastic smoke is among the most harmful. Let us make sure every lane has a covered bin.',
      title: 'No garbage burning in our society',
      body: 'Burning garbage, especially plastic, releases toxic smoke that drifts into homes. Please use the covered bins and the daily collection. Fires can be reported to your municipal complaint helpline or the CPCB Sameer app.',
      checklist: [
        'Place covered bins in every lane',
        'Agree a daily collection time',
        'Separate dry and wet waste',
        'Ask guards to stop any fire politely',
        'Share the helpline number in the group'
      ]
    },
    idling_cars: {
      ask: 'Please switch off engines while waiting at the gate or for school pick-up. Idling cars fill the gate area with exhaust.',
      title: 'Please switch off engines at the gate',
      body: 'Cars and generators left running at the gate fill the entrance with exhaust, right where children wait for school buses. Please switch off while you wait.',
      checklist: [
        'Put a "Switch off engine" sign at the gate',
        'Mark a waiting spot away from the bus stop',
        'Ask guards to remind drivers politely',
        'Stagger school pick-up times',
        'Review after two weeks'
      ]
    },
    construction_dust: {
      ask: 'Repair and construction work is raising a lot of dust. Please cover materials and sprinkle water, and keep debris covered.',
      title: 'Please control construction dust',
      body: 'Uncovered sand, cement and debris add fine dust to the air we breathe. Please keep materials covered, sprinkle water during work and remove debris quickly.',
      checklist: [
        'Cover sand and debris with sheets',
        'Sprinkle water twice a day at sites',
        'Fix working hours with contractors',
        'Clear debris within 48 hours',
        'Name one resident to follow up'
      ]
    },
    firecrackers: {
      ask: 'Let us celebrate with lights and sweets instead of firecrackers this time. The smoke hangs over our homes for days.',
      title: 'A cleaner celebration this year',
      body: 'Firecracker smoke stays trapped in cold, still winter air for days. Let us celebrate with diyas, lights and a community gathering instead.',
      checklist: [
        'Plan a community diya evening',
        'Share this notice before the festival',
        'Ask families with elders about their needs',
        'Keep a first-aid kit ready',
        'Clean up together the next morning'
      ]
    },
    carpool: {
      ask: 'Many of us drive the same way every morning. A society carpool would cut traffic smoke and save fuel.',
      title: 'Join the society carpool',
      body: 'Sharing rides to offices and schools means fewer cars on our roads and less exhaust at our gate. Add your route and timing to the sign-up sheet.',
      checklist: [
        'Start a sign-up sheet by route and time',
        'Make a carpool group on WhatsApp',
        'Mark a pick-up point inside the gate',
        'Agree a simple cost-sharing rule',
        'Review after one month'
      ]
    }
  }
};

export const MOHALLA_HI: MohallaCopy = {
  opening: {
    polite: 'नमस्ते पड़ोसियों। हवा इतनी ख़राब है, तो सभी परिवारों से एक छोटा सा निवेदन।',
    firm: 'प्रिय निवासियों, हमारे इलाके की हवा नुकसानदेह स्तर पर है और हमें मिलकर कदम उठाना होगा।'
  },
  closing: 'धन्यवाद। हमारे बच्चे और बुज़ुर्ग रोज़ यही हवा साँस में लेते हैं।',
  issues: {
    leaf_burning: {
      ask: 'कृपया सूखे पत्ते न जलाएँ। धुआँ गली की ऊँचाई पर रहता है और हर घर में आता है। पत्तों से अच्छी खाद बन सकती है।',
      title: 'कृपया पत्ते न जलाएँ',
      body: 'पत्ते जलाने से गाढ़ा धुआँ उसी ऊँचाई पर फैलता है जहाँ बच्चे चलते हैं और बुज़ुर्ग बैठते हैं। पत्ते पार्क के पास खाद के गड्ढे में डालें। पत्ते जलाने की शिकायत नगर निगम की हेल्पलाइन या CPCB के Sameer ऐप पर की जा सकती है।',
      checklist: [
        'पार्क के पास खाद का गड्ढा बनाएँ',
        'माली के लिए पत्ते इकट्ठा करने का दिन तय करें',
        'यह नोटिस दोनों गेट पर लगाएँ',
        'ग्रुप में हेल्पलाइन नंबर साझा करें',
        'हर रविवार खाद का गड्ढा देखें'
      ]
    },
    garbage_burning: {
      ask: 'कृपया कूड़ा न जलाएँ, छोटा ढेर भी नहीं। प्लास्टिक का धुआँ सबसे नुकसानदेह होता है। हर गली में ढका हुआ कूड़ेदान रखें।',
      title: 'सोसाइटी में कूड़ा जलाना मना है',
      body: 'कूड़ा, ख़ासकर प्लास्टिक, जलाने से ज़हरीला धुआँ घरों में आता है। ढके कूड़ेदान और रोज़ की कूड़ा-गाड़ी का इस्तेमाल करें। आग की शिकायत नगर निगम की हेल्पलाइन या CPCB के Sameer ऐप पर करें।',
      checklist: [
        'हर गली में ढका कूड़ेदान रखें',
        'रोज़ कूड़ा उठाने का समय तय करें',
        'सूखा और गीला कूड़ा अलग करें',
        'गार्ड से कहें कि आग दिखे तो विनम्रता से रोकें',
        'ग्रुप में हेल्पलाइन नंबर साझा करें'
      ]
    },
    idling_cars: {
      ask: 'गेट पर या स्कूल से बच्चों को लेते समय इंतज़ार करते हुए कृपया गाड़ी बंद कर दें। चालू गाड़ियाँ गेट को धुएँ से भर देती हैं।',
      title: 'गेट पर कृपया इंजन बंद करें',
      body: 'गेट पर चालू खड़ी गाड़ियाँ और जनरेटर वहीं धुआँ भरते हैं जहाँ बच्चे स्कूल बस का इंतज़ार करते हैं। इंतज़ार करते समय इंजन बंद रखें।',
      checklist: [
        'गेट पर "इंजन बंद करें" का बोर्ड लगाएँ',
        'बस स्टॉप से दूर इंतज़ार की जगह तय करें',
        'गार्ड से विनम्रता से याद दिलाने को कहें',
        'स्कूल से लेने का समय थोड़ा आगे-पीछे करें',
        'दो हफ़्ते बाद समीक्षा करें'
      ]
    },
    construction_dust: {
      ask: 'मरम्मत और निर्माण से बहुत धूल उड़ रही है। कृपया सामान ढककर रखें, पानी छिड़कें और मलबा ढका रखें।',
      title: 'कृपया निर्माण की धूल रोकें',
      body: 'खुली रेत, सीमेंट और मलबा हवा में बारीक धूल मिलाते हैं। सामान ढककर रखें, काम के दौरान पानी छिड़कें और मलबा जल्दी हटवाएँ।',
      checklist: [
        'रेत और मलबे को चादर से ढकें',
        'साइट पर दिन में दो बार पानी छिड़कें',
        'ठेकेदारों के साथ काम के घंटे तय करें',
        '48 घंटे में मलबा हटवाएँ',
        'देखरेख के लिए एक निवासी चुनें'
      ]
    },
    firecrackers: {
      ask: 'इस बार पटाखों की जगह दीयों और मिठाइयों से त्योहार मनाएँ। धुआँ कई दिन तक हमारे घरों पर टिका रहता है।',
      title: 'इस साल साफ़-सुथरा त्योहार',
      body: 'सर्दियों की ठंडी, रुकी हवा में पटाखों का धुआँ कई दिन फँसा रहता है। आइए दीयों, रोशनी और मिल-जुलकर त्योहार मनाएँ।',
      checklist: [
        'सोसाइटी में दीये की शाम रखें',
        'त्योहार से पहले यह नोटिस साझा करें',
        'बुज़ुर्गों वाले परिवारों से उनकी ज़रूरत पूछें',
        'फ़र्स्ट-एड किट तैयार रखें',
        'अगली सुबह मिलकर सफ़ाई करें'
      ]
    },
    carpool: {
      ask: 'हम में से कई लोग रोज़ सुबह एक ही रास्ते जाते हैं। सोसाइटी कारपूल से ट्रैफ़िक का धुआँ और ईंधन दोनों बचेंगे।',
      title: 'सोसाइटी कारपूल से जुड़ें',
      body: 'दफ़्तर और स्कूल के लिए साथ जाने से सड़कों पर कम गाड़ियाँ और गेट पर कम धुआँ होगा। अपना रास्ता और समय साइन-अप शीट में लिखें।',
      checklist: [
        'रास्ते और समय के हिसाब से साइन-अप शीट बनाएँ',
        'कारपूल का WhatsApp ग्रुप बनाएँ',
        'गेट के अंदर पिक-अप की जगह तय करें',
        'ख़र्च बाँटने का आसान नियम तय करें',
        'एक महीने बाद समीक्षा करें'
      ]
    }
  }
};
