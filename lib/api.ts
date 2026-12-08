export type Locale = "fr" | "en" | "ar"
export type Category = "Monuments" | "Museums" | "Neighborhoods" | "Activities" | "Food"
export type City = {
  id: string
  imageKey: string
  name: string
  arabic: string
  image: string
  imageAlt: Record<Locale, string>
  region: string
  description: string
  descriptions: Record<Locale, string>
  lat: number
  lng: number
}
export type Place = {
  id: string
  city: string
  category: Category
  name: Record<Locale, string>
  description: Record<Locale, string>
  lat: number
  lng: number
  price: number
  duration: number
  hours: string
  images: [string, string]
  imageAlts?: [Record<Locale, string>, Record<Locale, string>]
  popularity: number
}

const citiesData: Array<{
  imageKey: string
  name: string
  arabic: string
  region: string
  lat: number
  lng: number
  descriptions: Record<Locale, string>
  imageAlt: Record<Locale, string>
}> = [
  {
    imageKey: "marrakech",
    name: "Marrakech",
    arabic: "مراكش",
    region: "Marrakech-Safi",
    lat: 31.6295,
    lng: -7.9811,
    descriptions: {
      fr: "Ville impériale au pied du Haut Atlas, célèbre pour sa médina, la Koutoubia et la place Jemaa el-Fna.",
      en: "Imperial city at the foot of the High Atlas, known for its medina, the Koutoubia Mosque, and Jemaa el-Fna.",
      ar: "مدينة إمبراطورية عند سفح الأطلس الكبير، تشتهر بمدينتها العتيقة ومسجد الكتبية وساحة جامع الفنا.",
    },
    imageAlt: {
      fr: "Minaret de la mosquée Koutoubia dominant les toits de Marrakech",
      en: "Minaret of the Koutoubia Mosque rising above Marrakech rooftops",
      ar: "صومعة مسجد الكتبية تطل على أسطح مدينة مراكش",
    },
  },
  {
    imageKey: "fes",
    name: "Fès",
    arabic: "فاس",
    region: "Fès-Meknès",
    lat: 34.0331,
    lng: -5.0003,
    descriptions: {
      fr: "Capitale spirituelle et artisanale du Maroc, abritant la médina historique de Fès el-Bali et l'université Al Quaraouiyine.",
      en: "Morocco's spiritual and craft capital, home to the historic medina of Fès el-Bali and Al Quaraouiyine.",
      ar: "العاصمة الروحية والحرفية للمغرب، وتضم المدينة العتيقة لفاس البالي وجامعة القرويين.",
    },
    imageAlt: {
      fr: "Porte Bab Bou Jeloud ornée de zellige bleu à l'entrée de la médina de Fès",
      en: "Bab Bou Jeloud gate decorated with blue zellige tilework at the entrance to Fès medina",
      ar: "باب أبي الجنود المزخرف بالزليج الأزرق عند مدخل المدينة العتيقة لفاس",
    },
  },
  {
    imageKey: "chefchaouen",
    name: "Chefchaouen",
    arabic: "شفشاون",
    region: "Tanger-Tétouan",
    lat: 35.1688,
    lng: -5.2636,
    descriptions: {
      fr: "Ville perchée dans les montagnes du Rif, reconnue pour ses ruelles chaulées de bleu et son artisanat montagnard.",
      en: "Mountain town nestled in the Rif range, recognized for its blue-washed alleys and local crafts.",
      ar: "مدينة جبلية في جبال الريف، تشتهر بأزقتها المطلية بالأزرق وحرفها التقليدية.",
    },
    imageAlt: {
      fr: "Ruelle peinte en bleu dans la médina de Chefchaouen",
      en: "Blue-painted narrow street in the medina of Chefchaouen",
      ar: "زقاق مطلي باللون الأزرق في المدينة العتيقة لشفشاون",
    },
  },
  {
    imageKey: "casablanca",
    name: "Casablanca",
    arabic: "الدار البيضاء",
    region: "Casablanca-Settat",
    lat: 33.5731,
    lng: -7.5898,
    descriptions: {
      fr: "Métropole économique sur la côte atlantique, mêlant patrimoine Art déco et la monumentale mosquée Hassan II.",
      en: "Economic metropolis on the Atlantic coast, combining Art Deco heritage with the monumental Hassan II Mosque.",
      ar: "الحاضرة الاقتصادية على الساحل الأطلسي، تجمع بين عمارة الآرت ديكو ومسجد الحسن الثاني.",
    },
    imageAlt: {
      fr: "Mosquée Hassan II au bord de l'océan Atlantique à Casablanca",
      en: "Hassan II Mosque overlooking the Atlantic Ocean in Casablanca",
      ar: "مسجد الحسن الثاني المطل على المحيط الأطلسي في الدار البيضاء",
    },
  },
  {
    imageKey: "rabat",
    name: "Rabat",
    arabic: "الرباط",
    region: "Rabat-Salé",
    lat: 34.0209,
    lng: -6.8416,
    descriptions: {
      fr: "Capitale administrative du Maroc à l'embouchure du Bouregreg, entre la kasbah des Oudayas, jardins et avenues modernes.",
      en: "Administrative capital of Morocco at the Bouregreg estuary, uniting the Kasbah of the Udayas, gardens, and modern avenues.",
      ar: "العاصمة الإدارية للمغرب عند مصب نهر أبي رقراق، بين قصبة الأوداية والحدائق والشوارع الحديثة.",
    },
    imageAlt: {
      fr: "Ruelle bleue et blanche à l'intérieur de la kasbah des Oudayas à Rabat",
      en: "Blue-and-white alley inside the Kasbah of the Udayas in Rabat",
      ar: "زقاق أزرق وأبيض داخل قصبة الأوداية في الرباط",
    },
  },
  {
    imageKey: "essaouira",
    name: "Essaouira",
    arabic: "الصويرة",
    region: "Marrakech-Safi",
    lat: 31.5085,
    lng: -9.7595,
    descriptions: {
      fr: "Cité portuaire fortifiée sur l'Atlantique, appréciée pour ses remparts du XVIIIe siècle, son port de pêche et les alizés.",
      en: "Fortified Atlantic port town valued for its 18th-century ramparts, fishing harbor, and steady trade winds.",
      ar: "مدينة ساحلية محصنة على الأطلسي، تشتهر بأسوارها التاريخية وميناء الصيد ورياحها اللطيفة.",
    },
    imageAlt: {
      fr: "Port de pêche d'Essaouira vu à travers les remparts de la Sqala",
      en: "Essaouira fishing harbor seen through the historic Sqala ramparts",
      ar: "ميناء الصيد في الصويرة كما يظهر من خلال أسوار السقالة التاريخية",
    },
  },
  {
    imageKey: "tangier",
    name: "Tangier",
    arabic: "طنجة",
    region: "Tanger-Tétouan",
    lat: 35.7595,
    lng: -5.834,
    descriptions: {
      fr: "Porte maritime sur le détroit de Gibraltar, marquée par sa kasbah perchée, sa médina et une longue histoire cosmopolite.",
      en: "Maritime gateway on the Strait of Gibraltar, shaped by its hilltop kasbah, medina, and cosmopolitan heritage.",
      ar: "بوابة بحرية على مضيق جبل طارق، تتميز بقصبتها المرتفعة ومدينتها العتيقة وتاريخها العريق.",
    },
    imageAlt: {
      fr: "Vue sur les maisons et ruelles de la médina de Tanger",
      en: "View over the whitewashed houses and lanes of Tangier's medina",
      ar: "إطلالة على بيوت وأزقة المدينة العتيقة في طنجة",
    },
  },
  {
    imageKey: "meknes",
    name: "Meknès",
    arabic: "مكناس",
    region: "Fès-Meknès",
    lat: 33.8935,
    lng: -5.5473,
    descriptions: {
      fr: "Ancienne capitale impériale de Moulay Ismaïl, connue pour ses portes monumentales, ses greniers et la proximité de Volubilis.",
      en: "Former imperial capital of Moulay Ismaïl, known for monumental gates, historic granaries, and nearby Volubilis.",
      ar: "عاصمة إمبراطورية سابقة في عهد المولى إسماعيل، تشتهر بأبوابها الضخمة ومآثرها التاريخية وقربها من وليلي.",
    },
    imageAlt: {
      fr: "Porte monumentale Bab Mansour à Meknès",
      en: "Monumental Bab Mansour gateway in Meknès",
      ar: "بوابة باب المنصور الأثرية في مكناس",
    },
  },
  {
    imageKey: "ouarzazate",
    name: "Ouarzazate",
    arabic: "ورزازات",
    region: "Drâa-Tafilalet",
    lat: 30.9335,
    lng: -6.937,
    descriptions: {
      fr: "Carrefour des vallées présahariennes, célèbre pour ses kasbahs en terre crue, Aït Benhaddou et ses studios de cinéma.",
      en: "Crossroads of pre-Saharan valleys, noted for earthen kasbahs, nearby Aït Benhaddou, and film studios.",
      ar: "ملتقى الواحات والوديان الجنوبية، تشتهر بقصباتها الطينية وقصر آيت بن حدو واستوديوهات السينما.",
    },
    imageAlt: {
      fr: "Ksar en terre d'Aït Benhaddou près de Ouarzazate",
      en: "Earthen ksar of Aït Benhaddou near Ouarzazate",
      ar: "قصر آيت بن حدو الطيني قرب ورزازات",
    },
  },
  {
    imageKey: "agadir",
    name: "Agadir",
    arabic: "أكادير",
    region: "Souss-Massa",
    lat: 30.4278,
    lng: -9.5981,
    descriptions: {
      fr: "Grande station balnéaire de la côte du Souss, dotée d'une large baie sableuse, de la colline d'Oufella et du Souk El Had.",
      en: "Major coastal city in the Souss region, featuring a wide sandy bay, the Oufella hilltop kasbah, and Souk El Had.",
      ar: "مدينة ساحلية في جهة سوس ماسة، تتميز بشاطئها الرملي الواسع وتلة قصبة أكادير أوفلا وسوق الأحد.",
    },
    imageAlt: {
      fr: "Plage et baie d'Agadir dominées par la colline de la Kasbah",
      en: "Agadir beach and bay overlooked by the Kasbah hill",
      ar: "شاطئ وخليج أكادير وتطل عليهما تلة القصبة",
    },
  },
]

export const cities: City[] = citiesData.map((c) => ({
  id: c.imageKey,
  imageKey: c.imageKey,
  name: c.name,
  arabic: c.arabic,
  image: `/images/cities/${c.imageKey}.webp`,
  imageAlt: c.imageAlt,
  region: c.region,
  description: c.descriptions.fr,
  descriptions: c.descriptions,
  lat: c.lat,
  lng: c.lng,
}))

const titles: [string, string, string, Category, string, string, string, string, number, number][] = [
  ["marrakech", "Jardin Majorelle", "Majorelle Garden", "Activities", "حديقة ماجوريل", "Jardin botanique conçu par Jacques Majorelle dans les années 1920, célèbre pour ses façades bleu cobalt et sa collection de cactus.", "Botanical garden created by Jacques Majorelle in the 1920s, known for its cobalt-blue pavilions and desert flora.", "حديقة نباتية أنشأها جاك ماجوريل في عشرينيات القرن الماضي، تشتهر بمبانيها الزرقاء ومجموعتها الغنية من الصبار.", 150, 90],
  ["marrakech", "Palais Bahia", "Bahia Palace", "Monuments", "قصر الباهية", "Palais du XIXe siècle édifié pour les vizirs de Marrakech, remarquable par ses patios de marbre et ses plafonds en cèdre peint.", "19th-century palace built for Marrakech viziers, notable for marble courtyards and painted cedarwood ceilings.", "قصر من القرن التاسع عشر بُني لوزراء مراكش، يتميز بأفنيته الرخامية وأسقفه الخشبية المنقوشة.", 70, 100],
  ["marrakech", "Médina & souks", "Medina & Souks", "Neighborhoods", "المدينة والأسواق", "Cœur historique de Marrakech classé à l'UNESCO, organisé en quartiers d'artisans du cuir, du cuivre, des épices et du textile.", "UNESCO-listed historic core of Marrakech, organized into traditional guilds for leather, metalwork, spices, and textiles.", "القلب التاريخي لمراكش المصنف ضمن التراث العالمي، يضم أسواقًا متخصصة في الجلد والنحاس والتوابل والنسيج.", 0, 120],
  ["fes", "Médersa Bou Inania", "Bou Inania Madrasa", "Museums", "مدرسة بو عنانية", "École coranique mérinide achevée en 1357, ornée de stuc ciselé, de zellige géométrique et de boiseries en cèdre.", "Marinid theological college completed in 1357, decorated with carved stucco, geometric zellige, and cedar woodwork.", "مدرسة مرينية أُنشئت سنة ١٣٥٧، تتزين بالجبس المنحوت والزليج الهندسي والخشب المنقوش.", 30, 75],
  ["fes", "Tanneries Chouara", "Chouara Tannery", "Activities", "دباغة الشوارة", "Atelier traditionnel de teinture du cuir en plein air datant du XIe siècle, visible depuis les terrasses environnantes.", "Traditional open-air leather dyeing pits operating since the 11th century, viewed from surrounding terraces.", "مدابغ تقليدية في الهواء الطلق تعود للقرن الحادي عشر، يمكن مشاهدتها من الشرفات المطلة عليها.", 0, 45],
  ["fes", "Fondouk Nejjarine", "Fondouk el-Nejjarine", "Museums", "فندق النجارين", "Ancien caravansérail du XVIIIe siècle restauré en musée consacré aux arts et outils traditionnels du travail du bois.", "Restored 18th-century caravanserai housing a museum dedicated to traditional Moroccan woodworking arts and tools.", "خان تاريخي من القرن الثامن عشر جرى ترميمه ليصبح متحفًا لفنون وأدوات النجارة التقليدية.", 20, 60],
  ["chefchaouen", "Place Outa el Hammam", "Outa el Hammam Square", "Neighborhoods", "ساحة وطاء الحمام", "Place centrale pavée de Chefchaouen bordée de cafés, face à la Grande Mosquée et aux murs de la kasbah.", "Central cobbled square of Chefchaouen lined with cafés, facing the Great Mosque and the kasbah walls.", "الساحة الرئيسية المرصوفة في شفشاون، تحيط بها المقاهي وتواجه المسجد الأعظم وأسوار القصبة.", 0, 60],
  ["chefchaouen", "Kasbah de Chefchaouen", "Chefchaouen Kasbah", "Monuments", "قصبة شفشاون", "Forteresse en pisé du XVe siècle abritant des jardins ombragés, d'anciennes cellules et un petit musée ethnographique.", "15th-century rammed-earth fortress enclosing shaded gardens, historic towers, and a small ethnographic museum.", "حصن تاريخي من القرن الخامس عشر يضم حدائق ظليلة وأبراجًا قديمة ومتحفًا إثنوغرافيًا صغيرًا.", 60, 60],
  ["casablanca", "Mosquée Hassan II", "Hassan II Mosque", "Monuments", "مسجد الحسن الثاني", "Édifice religieux inauguré en 1993 sur un promontoire de l'Atlantique, doté d'un minaret de 210 mètres et d'un toit ouvrant.", "Monumental mosque inaugurated in 1993 on an Atlantic promontory, featuring a 210-meter minaret and retractable roof.", "صرح ديني افتُتح سنة ١٩٩٣ على حافة المحيط الأطلسي، يتميز بمئذنته الشاهقة التي يبلغ ارتفاعها ٢١٠ أمتار.", 140, 120],
  ["casablanca", "Villa des Arts", "Villa des Arts", "Museums", "فيلا الفنون", "Résidence Art déco de 1934 transformée en espace d'exposition dédié à l'art contemporain et moderne marocain.", "1934 Art Deco villa converted into an exhibition gallery focused on modern and contemporary Moroccan art.", "فيلا على طراز الآرت ديكو تعود لعام ١٩٣٤، تحولت إلى فضاء لمعارض الفن المغربي الحديث والمعاصر.", 20, 60],
  ["rabat", "Kasbah des Oudayas", "Kasbah of the Udayas", "Monuments", "قصبة الأوداية", "Citadelle almohade du XIIe siècle dominant l'Atlantique, connue pour ses ruelles bleues et le jardin andalou.", "12th-century Almohad citadel overlooking the Atlantic, known for its blue-and-white lanes and Andalusian garden.", "قلعة موحدية من القرن الثاني عشر تطل على المحيط، تشتهر بأزقتها الزرقاء والبيضاء وحديقتها الأندلسية.", 0, 75],
  ["rabat", "Tour Hassan", "Hassan Tower", "Monuments", "صومعة حسان", "Minaret inachevé en grès rouge commencé au XIIe siècle, entouré d'une esplanade de colonnes face au mausolée Mohammed V.", "Unfinished 12th-century red-sandstone minaret surrounded by a forest of columns opposite the Mohammed V Mausoleum.", "صومعة غير مكتملة من الحجر الرملي الأحمر تعود للقرن الثاني عشر، تحيط بها أعمدة أثرية قرب ضريح محمد الخامس.", 0, 45],
  ["essaouira", "Skala de la Ville", "Skala de la Ville", "Monuments", "سقالة المدينة", "Bastion d'artillerie du XVIIIe siècle face à l'océan Atlantique, ponctué de canons anciens et d'échoppes de marqueterie.", "18th-century coastal artillery bastion facing the Atlantic, lined with historic cannons and wood-inlay workshops.", "حصن ساحلي من القرن الثامن عشر يواجه المحيط الأطلسي، يضم مدافع قديمة وورشًا لصناعة الخشب.", 0, 60],
  ["essaouira", "Port & marché aux poissons", "Fishing Port & Fish Market", "Food", "ميناء السمك", "Port de pêche actif aux barques bleues où l'on achète le poisson frais du jour pour le faire griller sur place.", "Working fishing harbor with blue wooden boats where fresh daily catch can be bought and grilled nearby.", "ميناء صيد نشط بقواربه الزرقاء حيث يمكن شراء السمك الطازج وشويه في المطاعم المجاورة.", 100, 75],
  ["essaouira", "Médina d'Essaouira", "Medina of Essaouira", "Neighborhoods", "مدينة الصويرة", "Médina fortifiée au plan régulier du XVIIIe siècle, classée à l'UNESCO pour ses façades blanches et ses volets bleus.", "18th-century walled medina laid out on a grid plan, UNESCO-listed for its whitewashed facades and blue shutters.", "مدينة عتيقة محصنة تعود للقرن الثامن عشر، مصنفة ضمن التراث العالمي بواجهاتها البيضاء ونوافذها الزرقاء.", 0, 90],
  ["tangier", "Cap Spartel", "Cape Spartel", "Activities", "رأس سبارتيل", "Promontoire rocheux à l'extrême nord-ouest du Maroc marquant la rencontre entre l'océan Atlantique et la Méditerranée.", "Rocky headland at Morocco's northwestern tip marking the meeting point of the Atlantic Ocean and Mediterranean Sea.", "رأس صخري في أقصى شمال غرب المغرب يشير إلى نقطة التقاء المحيط الأطلسي بالبحر الأبيض المتوسط.", 30, 60],
  ["tangier", "Musée de la Kasbah", "Kasbah Museum", "Museums", "متحف القصبة", "Ancien palais du sultan Dar el Makhzen présentant des collections archéologiques de la région du détroit de Tanger.", "Former Dar el Makhzen sultan's palace displaying archaeological and cultural collections from the Tangier region.", "قصر دار المخزن السابق الذي يعرض مجموعات أثرية وتاريخية من منطقة طنجة والشمال.", 30, 60],
  ["tangier", "Grand Socco", "Grand Socco", "Neighborhoods", "السوق الكبير", "Place historique reliant la médina de Tanger à la ville nouvelle, bordée par le cinéma Rif et les jardins de la Mendoubia.", "Historic plaza linking Tangier's medina with the modern town, bordered by the Cinémathèque and Mendoubia Gardens.", "ساحة تاريخية تربط المدينة العتيقة لطنجة بالمدينة الحديثة، وتجاورها سينما الريف وحدائق المندوبية.", 0, 45],
  ["meknes", "Bab Mansour", "Bab Mansour Gate", "Monuments", "باب المنصور", "Porte impériale achevée en 1732, ornée de colonnes de marbre réemployées et de panneaux de zellige vert et blanc.", "Imperial gateway completed in 1732, decorated with marble columns and intricate green-and-white zellige panels.", "بوابة إمبراطورية اكتمل بناؤها عام ١٧٣٢، تتزين بأعمدة رخامية ولوحات زليج خضراء وبيضاء دقيقة.", 0, 30],
  ["meknes", "Mausolée Moulay Ismaïl", "Mausoleum of Moulay Ismail", "Monuments", "ضريح مولاي إسماعيل", "Complexe funéraire du XVIIIe siècle dédié au sultan bâtisseur de Meknès, doté de cours calmes et de fontaines en zellige.", "18th-century mausoleum complex honoring the sultan who built Meknès, featuring quiet courtyards and zellige fountains.", "مجمع ضريح من القرن الثامن عشر مخصص للسلطان المولى إسماعيل، يضم أفنية هادئة ونوافير من الزليج.", 0, 60],
  ["meknes", "Musée Dar Jamai", "Dar Jamai Museum", "Museums", "متحف دار الجامعي", "Demeure bourgeoise de 1882 abritant des collections de céramiques, bijoux, tapis et boiseries traditionnelles du Moyen Atlas.", "1882 aristocratic residence housing collections of ceramics, jewelry, carpets, and traditional Middle Atlas woodwork.", "إقامة تاريخية من عام ١٨٨٢ تحتضن مجموعات من الخزف والحلي والسجاد والخشب التقليدي للأطلس المتوسط.", 20, 60],
  ["ouarzazate", "Aït Ben Haddou", "Aït Benhaddou", "Monuments", "آيت بن حدو", "Ksar fortifié en terre crue sur l'ancienne route caravanière entre le Sahara et Marrakech, classé au patrimoine mondial.", "Fortified earthen village along the historic caravan route between the Sahara and Marrakech, a UNESCO World Heritage site.", "قصر طيني محصن على طريق القوافل القديم بين الصحراء ومراكش، ومصنف ضمن التراث العالمي لليونسكو.", 20, 120],
  ["ouarzazate", "Kasbah Taourirt", "Taourirt Kasbah", "Monuments", "قصبة تاوريرت", "Citadelle en pisé du XIXe siècle au cœur de Ouarzazate, reconnaissable à ses tours crénelées et ses couloirs labyrinthiques.", "19th-century rammed-earth citadel in central Ouarzazate, recognizable by its crenellated towers and labyrinthine halls.", "قصبة من الطين المدكوك تعود للقرن التاسع عشر وسط ورزازات، تتميز بأبراجها المزخرفة وممراتها المتشابكة.", 20, 75],
  ["ouarzazate", "Musée du cinéma", "Cinema Museum", "Museums", "متحف السينما", "Espace exposant décors, costumes et accessoires issus des grands tournages internationaux réalisés dans la région.", "Museum displaying film sets, costumes, and props from international productions shot in the Ouarzazate region.", "متحف يعرض ديكورات وأزياء ومعدات تصوير من الأفلام العالمية التي صُوّرت في منطقة ورزازات.", 30, 60],
  ["agadir", "Souk El Had", "Souk El Had", "Food", "سوق الأحد", "Grand marché urbain ceint de remparts réunissant des milliers d'étals d'épices, d'huile d'argan, d'agrumes et d'artisanat.", "Large walled urban market gathering thousands of stalls selling spices, argan oil, citrus fruit, and local crafts.", "سوق حضري كبير محاط بأسوار يضم آلاف المتاجر لبيع التوابل وزيت الأركان والحوامض والصناعة التقليدية.", 0, 90],
  ["agadir", "Kasbah Agadir Oufella", "Agadir Oufella Kasbah", "Monuments", "قصبة أكادير أوفلا", "Site fortifié du XVIe siècle perché à 236 mètres au-dessus de l'océan, offrant un panorama complet sur la baie d'Agadir.", "16th-century hilltop fortress perched 236 meters above the ocean, offering a sweeping panorama of Agadir Bay.", "حصن تاريخي من القرن السادس عشر يرتفع ٢٣٦ مترًا فوق سطح البحر، ويوفر إطلالة بانورامية على خليج أكادير.", 0, 60],
  ["agadir", "Vallée des Oiseaux", "Valley of the Birds", "Activities", "وادي الطيور", "Parc urbain ombragé traversant le centre d'Agadir jusqu'au front de mer, peuplé d'oiseaux exotiques et d'essences locales.", "Shaded urban park running through central Agadir toward the seafront, home to exotic birds and local plant species.", "حديقة حضرية ظليلة تمتد وسط أكادير نحو الواجهة البحرية، وتضم طيورًا متنوعة ونباتات محلية.", 0, 45],
  ["marrakech", "Jemaa el-Fna", "Jemaa el-Fna", "Food", "جامع الفنا", "Place emblématique de Marrakech animée du matin à la nuit par conteurs, musiciens et stands de cuisine de rue.", "Iconic Marrakech square animated from morning until late night by storytellers, musicians, and open-air food stalls.", "ساحة مراكش الشهيرة التي تنبض بالحياة من الصباح حتى الليل بالحكواتيين والموسيقيين وأكشاك الطعام.", 50, 90],
  ["marrakech", "Musée Yves Saint Laurent", "Yves Saint Laurent Museum", "Museums", "متحف إيف سان لوران", "Bâtiment contemporain en brique de terre cuite consacré à l'œuvre du couturier et à son lien durable avec Marrakech.", "Contemporary terracotta-brick museum dedicated to the designer's work and his lasting connection to Marrakech.", "متحف معاصر من الآجر الطيني مخصص لأعمال المصمم إيف سان لوران وعلاقته الوثيقة بمدينة مراكش.", 140, 75],
  ["marrakech", "Palais El Badi", "El Badi Palace", "Monuments", "قصر البديع", "Vestiges monumentaux du palais construit à la fin du XVIe siècle par le sultan saadien Ahmed al-Mansour.", "Monumental ruins of the late-16th-century palace built by Saadian Sultan Ahmad al-Mansur.", "أطلال ضخمة لقصر بناه السلطان السعدي أحمد المنصور الذهبي أواخر القرن السادس عشر.", 70, 75],
]

const coords: [number, number][] = [
  [31.641, -8.003], [31.621, -7.986], [31.630, -7.990],
  [34.064, -4.973], [34.065, -4.999], [34.055, -4.978],
  [35.168, -5.263], [35.170, -5.269],
  [33.608, -7.632], [33.588, -7.624],
  [34.032, -6.836], [34.024, -6.822],
  [31.513, -9.770], [31.510, -9.766], [31.512, -9.761],
  [35.7889, -5.9240], [35.787, -5.811], [35.778, -5.811],
  [33.895, -5.554], [33.883, -5.560], [33.893, -5.545],
  [31.0472, -7.1297], [30.919, -6.901], [30.925, -6.912],
  [30.421, -9.598], [30.427, -9.589], [30.416, -9.598],
  [31.625, -7.989], [31.641, -8.002], [31.620, -7.992],
]

export const places: Place[] = titles.map(([cityId, title, enTitle, category, arName, fr, en, ar, price, duration], i) => {
  const city = cities.find((c) => c.id === cityId) || cities[0]
  const [lat, lng] = coords[i]
  return {
    id: `place-${i + 1}`,
    city: city.id,
    category,
    name: { fr: title, en: enTitle, ar: arName },
    description: { fr, en, ar },
    lat,
    lng,
    price,
    duration,
    hours: i % 4 === 0 ? "09:00–18:00" : "10:00–19:00",
    popularity: 96 - i * 2,
    images: [`/images/places/place-${i + 1}-a.webp`, `/images/places/place-${i + 1}-b.webp`],
    imageAlts: [
      { fr: `${title} — vue principale`, en: `${enTitle} — main view`, ar: `${arName} — المنظر الرئيسي` },
      { fr: `${title} — détail du site`, en: `${enTitle} — site detail`, ar: `${arName} — تفاصيل الموقع` },
    ],
  }
})

export async function getCities() { return cities }
export function normalizeSearchText(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").toLocaleLowerCase()
}
export async function getPlaces(filters: { city?: string; category?: string; query?: string; budget?: number } = {}) {
  const tokens = normalizeSearchText(filters.query || "").split(/\s+/).filter(Boolean)
  return places.filter((p) => {
    const city = cities.find((c) => c.id === p.city)
    const searchable = normalizeSearchText(`${Object.values(p.name).join(" ")} ${Object.values(p.description).join(" ")} ${city?.name || ""} ${city?.arabic || ""} ${p.category}`)
    return (!filters.city || p.city === filters.city) && (!filters.category || p.category === filters.category) && (filters.budget === undefined || p.price <= filters.budget) && tokens.every((token) => searchable.includes(token))
  })
}
export async function getPlace(id: string) { return places.find((p) => p.id === id) }
export const categories: Category[] = ["Monuments", "Museums", "Neighborhoods", "Activities", "Food"]
export const photo = (p: Place) => p.images[0]
export const cityById = (id: string) => cities.find((c) => c.id === id)
