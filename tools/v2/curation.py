"""Données de curation à la main pour la carte v2 : noms historiques, exclusions, ajouts de lieux, ressources."""

# Villes de Natural Earth sans équivalent historique avant 1860 (ou simples banlieues) : on les ignore.
EXCLUDE = set("""Shenzhen|Dongguan|Zhuhai|Zhongshan|Huizhou|Daqing|Karamay|Panzhihua|Wuhai|Ordos|Shihezi|Tangshan|Anshan|Fushun|Benxi|Jiangmen|Zhanjiang
Dubaï|Charjah|Abou Dabi|Al-Aïn|Doha|Dammam|Qatif|Al Mubarraz|Al Khardj|Al-Jubayl|Hafar Al-Batin|Gizeh|Port-Saïd|Ismaïlia|Suez|Omdourman|Douma|Karadj|Khomeynishahr
Kuala Lumpur|Putrajaya|Shah Alam|Petaling Jaya|Klang|Subang Jaya|Seremban|Ampang|Johor Baharu|Pasir Gudang|Kajang|Batam|Bekasi|Tangerang|Depok|Bogor|Cimahi
Yokohama|Kawasaki|Chiba|Saitama|Sagamihara|Funabashi|Kawaguchi|Hachioji|Machida|Hamamatsu|Toyota|Kashiwa|Hirakata|Takatsuki|Toyonaka|Suita|Nishinomiya|Amagasaki|Higashiosaka
Seongnam|Bucheon|Ansan|Anyang|Goyang|Yongin|Suwon|Uijeongbu|Namyangju|Hwaseong
Taoyuan|Zhongli|New Taipei|Banqiao|Taichung|Kaohsiung|Hsinchu|Taipei
Nakhon Ratchasima|Samut Prakan|Nonthaburi|Pak Kret|Hat Yai
Mariupol|Marioupol|Horlivka|Makiïvka|Kramatorsk|Louhansk|Donetsk|Zaporijjia|Kryvyï Rih|Dnipro|Voljski|Chakhty|Armavir|Naltchik|Grozny|Vladikavkaz|Stavropol|Krasnodar|Sotchi|Novorossiisk|Rostov-sur-le-Don|Taganrog|Volgograd|Kropyvnytsky|Krementchouk|Bila Tserkva|Poltava|Tcherkassy|Vinnytsia|Mykolaïv|Kherson
Karaganda|Öskemen|Kampala|Jinja|Mbale|Arua|Nakuru|Eldoret|Kisumu|Nairobi|Moshi|Arusha|Dodoma|Mbeya|Morogoro|Mwanza|Addis-Abeba|Adama|Dire Dawa|Baher Dar|Dessie|Kosti|Wad Madani|Al-Qadarif|Chendi|Ad-Damazin
Kirikkale|Kırıkkale|Batman|Adapazarı|Izmit|Eskişehir|Kütahya|Elazığ|Adıyaman|Denizli|Sumqayıt|Zarka|Irbid|Amman|Dahuk
Hilla|Falloujah|Ramadi|Az Zubayr|Bakouba|Al Hilla|Al-Hufuf""".replace("\n", "|").split("|"))

# Noms utilisés à l'époque (NE -> nom affiché)
RENAME = {
    "Tokyo": "Edo", "Jakarta": "Batavia", "Ho Chi Minh City": "Saïgon", "Hô-Chi-Minh-Ville": "Saïgon", "Yangon": "Rangoun",
    "Istanbul": "Constantinople", "Hanoi": "Hanoï", "Ulan Bator": "Ourga", "Oulan-Bator": "Ourga", "Naypyidaw": "Ava",
    "Mandalay": "Mandalay", "Tehran": "Téhéran", "Téhéran": "Rey", "Dalian": "Port-Arthur", "Shenyang": "Moukden",
    "Harbin": "Ningouta", "Changchun": "Kirin", "Urumqi": "Dihua", "Ürümqi": "Dihua", "Hohhot": "Kuku-khoto", "Taiyuan": "Taiyuan",
    "Xi'an": "Chang'an", "Beijing": "Pékin", "Nanjing": "Nankin", "Guangzhou": "Canton", "Chongqing": "Tchongking", "Wuhan": "Wuchang",
    "Lanzhou": "Lanzhou", "Kunming": "Yunnan-fu", "Chengdu": "Tchengtou", "Fuzhou": "Fuzhou", "Qingdao": "Jiaozhou", "Zhengzhou": "Kaifeng",
    "Kaohsiung": "Takao", "Shantou": "Swatow", "Xiamen": "Amoy", "Haikou": "Qiongzhou", "Nanning": "Yongzhou", "Hefei": "Luzhou",
    "Guiyang": "Guiyang", "Changsha": "Changsha", "Nanchang": "Nanchang", "Jinan": "Jinan", "Tianjin": "Tianjin", "Shijiazhuang": "Zhending",
    "Bangkok": "Bangkok", "Kuching": "Kuching", "Phnom Penh": "Phnom Penh", "Vientiane": "Vientiane", "Naha": "Shuri", "Sapporo": "Matsumae",
    "Seoul": "Séoul", "Busan": "Pusan", "Incheon": "Chemulpo", "Pyongyang": "Pyongyang", "Ulsan": "Ulsan",
    "Surabaya": "Surabaya", "Bandung": "Bandung", "Medan": "Deli", "Palembang": "Palembang", "Makassar": "Makassar", "Denpasar": "Badung",
    "Kota Kinabalu": "Jesselton", "Bandar Seri Begawan": "Brunei", "Georgetown": "Penang", "George Town": "Penang",
}

# Importance historique : 1 grande métropole, 2 grande ville, 3 ville ; (en 1500-1860)
TIER = {
    1: "Constantinople|Le Caire|Bagdad|Damas|Alep|Ispahan|Tabriz|Pékin|Nankin|Hangzhou|Canton|Edo|Kyoto|Ōsaka|Osaka|Séoul|Hanoï|Ayutthaya|Bangkok|Pegu|Malacca|Mandalay|Chang'an|Suzhou|Yangzhou|Kaifeng|Mashhad|Chiraz|La Mecque|Alexandrie|Jérusalem|Sanaa|Aden|Ormuz".split("|"),
    2: """Louxor|Assouan|Médine|Djeddah|Mossoul|Bassorah|Kirkouk|Erbil|Kermanshah|Hamadan|Qazvin|Yazd|Kerman|Rey|Ourmia|Racht|Qom|Kashan|Konya|Bursa|Ankara|Sivas|Kayseri|Erzurum|Trébizonde|Diyarbakır|Adana|Tarse|Gaziantep|Antalya|Samsun|Smyrne|Izmir|Tbilissi|Erevan|Bakou|Gandja|Beyrouth|Tripoli|Hama|Homs|Lattaquié|Gaza|Hébron|Naplouse|Damiette|Rosette|Mansourah|Tanta|Assiout|Khartoum|Massaoua|Asmara|Mogadiscio|Mombasa|Kilwa|Zanzibar|Pate|Malindi|Zeila|Harar|Axoum|Mascate|Mouscat|Salalah|Mukalla|Mocha|Zabid|Taëf|Riyad|Hormuz|Bandar Abbas|Kuwait|Koweït|Manama|Bahreïn
Shanghai|Tianjin|Chongqing|Tchongking|Tchengtou|Wuchang|Changsha|Nanchang|Fuzhou|Quanzhou|Ningbo|Jinan|Taiyuan|Xi'an|Lanzhou|Datong|Luoyang|Zhengzhou|Hefei|Yunnan-fu|Guiyang|Guilin|Nanning|Shenyang|Moukden|Kirin|Dalian|Ourga|Kashgar|Yarkand|Khotan|Lhassa|Dihua|Turfan|Dunhuang|Dali|Hué|Saïgon|Phnom Penh|Angkor|Bagan|Ava|Rangoun|Chiang Mai|Luang Prabang|Vientiane|Brunei|Banten|Batavia|Surabaya|Aceh|Palembang|Makassar|Manille|Manila|Cebu|Ternate|Pusan|Pyongyang|Kaesong|Nara|Nagoya|Hiroshima|Kagoshima|Nagasaki|Sendai|Kanazawa|Fukuoka|Hakata|Sakai|Shuri|Matsumae|Tainan|Hsinchu""".replace("\n", "|").split("|"),
}

# Lieux historiques à ajouter : (nom, latitude, longitude, niveau, options)
ADD = """Constantinople|41.01|28.97|1|B FF
Smyrne|38.42|27.14|2|B
Trébizonde|41.0|39.72|2|B
Sinope|42.03|35.15|3|B
Antioche|36.2|36.16|3|
Alexandrette|36.58|36.17|3|B
Acre|32.93|35.08|3|B F
Palmyre|34.55|38.27|4|
Pétra|30.33|35.44|4|
Tabuk|28.38|36.57|4|
La Mecque|21.42|39.83|1|
Médine|24.47|39.61|2|
Zabid|14.2|43.32|3|B
Moka|13.32|43.25|3|B ca
Aden|12.78|45.03|1|B F
Sanaa|15.35|44.2|1|ca
Chibam|15.93|48.63|4|
Sohar|24.35|56.7|3|B
Mascate|23.61|58.59|2|B F
Ormuz|27.05|56.46|2|B FF
Bahreïn|26.23|50.58|3|B PE
Bassorah|30.5|47.8|2|B
Samarra|34.2|43.87|4|
Ctésiphon|33.09|44.58|4|
Persépolis|29.93|52.89|4|
Rey|35.59|51.43|3|
Nichapour|36.21|58.8|3|
Merv|37.66|62.19|3|
Boukhara|39.77|64.42|1|si
Samarcande|39.65|66.96|1|si
Khiva|41.38|60.36|3|
Ourgentch|42.33|59.15|4|
Astrakhan|46.35|48.04|3|B
Derbent|42.06|48.29|3|B F
Caffa|45.03|35.38|3|B
Azov|47.1|39.42|4|B
Bakhchisaraï|44.75|33.86|3|ho
Alexandrie|31.2|29.92|1|B
Rosette|31.4|30.42|3|B
Damiette|31.42|31.81|3|B
Suez|29.97|32.55|3|B
Tor|28.24|33.62|4|B
Louxor|25.7|32.64|3|
Assouan|24.09|32.9|3|
Berenice|23.9|35.47|4|B
Souakin|19.1|37.33|3|B
Massaoua|15.61|39.45|3|B
Axoum|14.13|38.72|3|
Zeila|11.35|43.47|3|B
Berbera|10.44|45.01|4|B
Harar|9.31|42.12|3|
Mogadiscio|2.05|45.34|2|B
Brava|1.11|44.03|3|B
Malindi|-3.22|40.12|3|B
Mombasa|-4.06|39.67|2|B F
Zanzibar|-6.16|39.19|2|B cn
Kilwa|-8.96|39.51|2|B
Pate|-2.13|41.07|3|B
Lamu|-2.27|40.9|4|B
Tombouctou|0|0|4|
Goa|15.5|73.83|1|B
Angkor|13.41|103.87|2|
Phimai|15.22|102.5|4|
Ayutthaya|14.35|100.57|1|B
Sukhothai|17.01|99.7|3|
Lopburi|14.8|100.62|3|
Chiang Mai|18.79|98.99|2|
Lampang|18.29|99.49|4|
Pegu|17.33|96.48|1|B
Martaban|16.5|97.62|3|B
Bagan|21.17|94.86|2|
Ava|21.87|95.98|2|
Amarapura|21.9|96.05|3|
Mandalay|21.97|96.08|2|
Prome|18.82|95.22|3|B
Arakan|20.74|93.23|3|B
Toungoo|18.94|96.43|3|
Moulmein|16.49|97.63|3|B te
Tavoy|14.08|98.2|4|B
Luang Prabang|19.89|102.13|2|
Vientiane|17.97|102.6|2|
Champassak|14.87|105.88|4|
Phnom Penh|11.56|104.93|2|B
Oudong|11.8|104.75|4|
Vijaya|13.78|109.22|3|B
Hoi An|15.88|108.33|3|B si
Hué|16.46|107.59|2|B F
Thang Long|21.03|105.85|1|
Haiphong|20.86|106.68|4|B
Thanh Hoa|19.8|105.78|3|
Saïgon|10.78|106.7|2|B ri
Hà Tiên|10.38|104.49|4|B
Malacca|2.19|102.25|1|B F
Johor|1.48|103.76|3|B
Singapour|1.29|103.85|4|B
Patani|6.87|101.25|3|B
Ligor|8.43|99.96|3|B
Kedah|6.12|100.37|3|B
Penang|5.41|100.33|4|B
Aceh|5.55|95.32|2|B pe
Pasai|5.18|97.05|3|B
Pedir|5.3|96.0|4|B
Jambi|-1.6|103.62|3|B
Palembang|-2.98|104.76|2|B
Bengkulu|-3.8|102.26|4|B pe
Banten|-6.03|106.15|2|B pe
Batavia|-6.13|106.82|3|B
Cirebon|-6.71|108.56|3|B
Demak|-6.89|110.64|3|B
Trowulan|-7.56|112.38|3|
Surabaya|-7.25|112.75|3|B
Gresik|-7.16|112.65|4|B
Mataram|-7.8|110.4|3|
Pajang|-7.55|110.77|4|
Blambangan|-8.28|114.37|4|B
Badung|-8.65|115.22|4|B
Makassar|-5.14|119.41|2|B
Banjarmasin|-3.32|114.59|3|B
Brunei|4.89|114.94|2|B
Sambas|1.36|109.3|4|B
Ternate|0.79|127.38|2|B cl
Tidore|0.68|127.4|3|B cl
Ambon|-3.7|128.18|3|B cl
Banda Neira|-4.52|129.9|3|B nm
Kupang|-10.17|123.58|4|B sw
Manille|14.6|120.98|2|B
Cebu|10.31|123.89|3|B
Jolo|6.05|121.0|3|B
Cotabato|7.2|124.25|4|B
Macao|22.19|113.54|3|B F
Canton|23.13|113.26|1|B po
Quanzhou|24.87|118.67|2|B si
Fuzhou|26.07|119.3|2|B th
Ningbo|29.87|121.55|2|B
Hangzhou|30.25|120.17|1|B si
Suzhou|31.3|120.62|1|si
Yangzhou|32.39|119.41|1|sl
Nankin|32.06|118.8|1|
Shanghai|31.23|121.47|3|B co
Jingdezhen|29.3|117.2|3|po
Kaifeng|34.8|114.31|1|
Luoyang|34.62|112.45|2|
Chang'an|34.27|108.95|1|
Pékin|39.9|116.4|1|F
Datong|40.08|113.3|2|F
Shanhaiguan|40.0|119.77|3|FF
Jiayuguan|39.8|98.29|3|FF
Dunhuang|40.14|94.66|3|
Turfan|42.95|89.18|3|
Hami|42.83|93.51|3|
Kashgar|39.47|75.99|2|
Yarkand|38.41|77.25|2|
Khotan|37.11|79.92|2|ja
Aksu|41.17|80.26|3|
Lhassa|29.65|91.12|2|
Shigatsé|29.27|88.88|3|
Gyantsé|28.92|89.6|4|
Dali|25.6|100.27|2|
Lijiang|26.87|100.23|4|
Yunnan-fu|25.04|102.71|2|me
Zigong|29.35|104.78|4|sl
Hanzhong|33.07|107.03|3|
Ourga|47.92|106.92|3|
Karakorum|47.2|102.84|3|
Kara-Khoto|41.95|101.07|4|
Kuku-khoto|40.84|111.75|3|
Moukden|41.8|123.43|2|F
Kirin|43.84|126.55|3|
Ningouta|44.35|129.5|4|fu
Aigoun|49.98|127.5|4|fu
Vladivostok|43.12|131.9|4|B
Pyongyang|39.02|125.75|2|
Kaesong|37.97|126.55|3|
Séoul|37.57|126.98|1|F
Pusan|35.1|129.04|3|B
Jeju|33.5|126.53|4|B
Nara|34.69|135.8|2|
Kyoto|35.01|135.77|1|
Ōsaka|34.69|135.5|1|B
Sakai|34.57|135.48|3|B
Edo|35.69|139.69|1|B F
Kamakura|35.32|139.55|3|B
Odawara|35.26|139.15|4|F
Nagoya|35.18|136.9|2|F
Kanazawa|36.56|136.66|2|
Sendai|38.27|140.87|2|
Hiraizumi|39.0|141.1|4|
Hakodate|41.77|140.73|4|B
Matsumae|41.43|140.11|4|B fu
Hiroshima|34.39|132.46|2|B
Hagi|34.41|131.4|3|B
Hakata|33.59|130.4|2|B
Nagasaki|32.75|129.88|2|B
Kagoshima|31.6|130.56|2|B
Shuri|26.21|127.72|2|B
Iwami|35.11|132.44|4|MI me
Sado|38.05|138.25|4|MI me
Tainan|22.99|120.21|3|B
Tamsui|25.17|121.44|4|B
Keelung|25.13|121.74|4|B
Lhassa|29.65|91.12|2|sf
Shigatsé|29.27|88.88|3|
Gyantsé|28.92|89.6|4|
Tsetang|29.26|91.77|4|
Nagchu|31.48|92.05|4|ho
Chamdo|31.14|97.17|3|
Gartok|31.5|80.4|4|ho
Dartsedo|30.05|102.0|3|th
Batang|30.0|99.1|4|
Litang|30.0|100.27|4|
Xining|36.62|101.77|3|F ho
Leh|34.17|77.58|3|
Skardu|35.3|75.63|4|
Gilgit|35.92|74.31|4|F
Khorog|37.49|71.55|4|ge
Faizabad|37.12|70.57|4|ge
Taxkorgan|37.77|75.23|4|
Pokhara|28.21|83.99|4|
Lo Manthang|29.18|83.95|4|ho
Thimphu|27.47|89.64|3|
Paro|27.43|89.41|4|F
Gangtok|27.33|88.61|4|
Tawang|27.59|91.86|4|
Kyirong|28.4|85.3|4|
Dingri|28.65|87.1|4|
Lijiang|26.87|100.23|4|
Zhongdian|27.82|99.7|4|
Baoshan|25.12|99.17|4|
Tengchong|25.02|98.5|4|
Guiyang|26.65|106.63|3|
Zunyi|27.7|106.93|4|
Anshun|26.25|105.95|4|
Kaili|26.58|107.98|4|
Lalibela|12.03|39.04|3|
Gondar|12.6|37.47|2|
Debre Markos|10.33|37.72|4|
Aksoum|14.13|38.72|3|
Adwa|14.17|38.9|4|"""

# Sites ruraux nommés : (nom, latitude, longitude, type, options)  ; type FA ferme, PL plantation, MI mine, SE saline, PE perlière, FO forêt
RURAL = """Perlières de Bahreïn|26.5|50.7|PE|pe
Mines de jade de Khotan|36.9|80.0|MI|ja
Mines de Badakhchan|36.9|70.8|MI|ge
Mines de cuivre de Yunnan|26.1|103.0|MI|me
Mines d'argent d'Iwami|35.1|132.4|MI|me
Mines d'or de Sado|38.1|138.3|MI|me
Mines de cuivre de Besshi|33.85|133.3|MI|me
Mines d'or du Kolyma|0|0|MI|me
Salines de Zigong|29.4|104.8|SE|sl
Salines de Yuncheng|35.0|110.9|SE|sl
Salines du Qaïdam|37.3|95.3|SE|sl
Salines de Lianshui|34.3|119.2|SE|sl
Salines de Kharg|29.2|50.3|SE|sl
Salines de la Mer Morte|31.4|35.4|SE|sl
Salines d'Aïn Amour|0|0|SE|sl
Plantations d'Ambon|-3.65|128.0|PL|sp
Plantations de Banda|-4.58|129.95|PL|sp
Plantations de Ternate|0.85|127.35|PL|sp
Plantations de Banten|-6.2|106.0|PL|sp
Plantations d'Aceh|5.2|95.9|PL|sp
Plantations de Bornéo|1.5|110.5|PL|sp
Plantations de thé du Fujian|27.5|118.0|PL|th
Plantations de thé du Zhejiang|30.0|119.5|PL|th
Plantations de thé du Yunnan|22.8|100.9|PL|th
Plantations de thé d'Anhui|30.3|117.7|PL|th
Plantations de mûriers de Huzhou|30.9|120.1|PL|si
Plantations de canne de Taïwan|23.0|120.4|PL|cs
Plantations de café de l'Arabie heureuse|14.5|43.4|PL|ca
Forêts de teck du Pegu|18.5|96.0|FO|te
Forêts de teck de Siam|18.2|100.0|FO|te
Forêts de santal de Timor|-9.6|124.3|FO|sp
Forêts de camphre de Bornéo|2.5|114.5|FO|sp
Forêts de cèdres du Liban|34.25|36.05|FO|te
Forêts de Mandchourie|47.5|130.0|FO|fu
Forêts de l'Amour|50.0|132.0|FO|fu
Forêts du Sichuan|30.5|103.0|FO|te
Forêts de Hokkaïdo|43.2|142.5|FO|fu
Forêts de Kiso|35.8|137.6|FO|te"""

# Spécialités par ville (nom affiché -> codes)
SPEC = {
    "Hangzhou": "si", "Suzhou": "si", "Nankin": "si", "Chengdu": "si", "Tchengtou": "si", "Canton": "po", "Quanzhou": "si", "Jingdezhen": "po",
    "Yangzhou": "sl", "Kaifeng": "ho", "Datong": "ho", "Lanzhou": "ho", "Kashgar": "si", "Samarcande": "si", "Boukhara": "si",
    "Ispahan": "si", "Tabriz": "si", "Chiraz": "co", "Rasht": "si", "Racht": "si", "Kerman": "co", "Yazd": "si", "Kashan": "si",
    "Damas": "si", "Alep": "si", "Bursa": "si", "Constantinople": "me", "Smyrne": "co", "Mossoul": "co", "Bagdad": "co", "Le Caire": "co",
    "Alexandrie": "co", "Louxor": "co", "Sanaa": "ca", "Aden": "ca", "Moka": "ca", "Ormuz": "pe", "Bahreïn": "pe", "Mascate": "en", "Salalah": "en",
    "Aceh": "sp", "Banten": "sp", "Ternate": "sp", "Malacca": "sp", "Manille": "sp", "Pegu": "ge", "Ava": "ge", "Mandalay": "ge",
    "Ayutthaya": "ri", "Saïgon": "ri", "Phnom Penh": "ri", "Hanoï": "si", "Thang Long": "si", "Hué": "sp",
    "Kyoto": "si", "Ōsaka": "ri", "Edo": "ri", "Nagasaki": "me", "Kanazawa": "ri", "Hiroshima": "ri", "Séoul": "ri", "Pyongyang": "me",
    "Moukden": "fu", "Kirin": "fu", "Ourga": "ho", "Lhassa": "sf", "Dali": "me", "Yunnan-fu": "me", "Fuzhou": "th", "Hefei": "ri",
}

FORTS = set("""Alep|Damas|Diyarbakır|Erzurum|Kars|Van|Trébizonde|Tbilissi|Erevan|Bakou|Derbent|Mossoul|Kirkouk|Bagdad|Kermanshah|Hamadan|Ormuz|Aden|Mascate|Le Caire|Jérusalem|Acre|Kerak
Pékin|Datong|Shanhaiguan|Jiayuguan|Taiyuan|Xi'an|Kaifeng|Nankin|Hangzhou|Moukden|Kirin|Pyongyang|Séoul|Edo|Nagoya|Hiroshima|Kumamoto|Himeji|Matsumae|Osaka|Ōsaka|Malacca|Hué|Ayutthaya|Pegu|Ava|Vijaya|Hanoï|Thang Long""".replace("\n", "|").split("|"))
