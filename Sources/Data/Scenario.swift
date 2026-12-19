import Foundation

/// Une situation de départ : la carte, les routes et les possessions de chacun.
struct Scenario {
    let name: String
    let startYear: Int
    let sites: [Site]
    let roads: [Road]
    let startingTreasury: Int
}

private func site(
    _ id: String,
    _ name: String,
    _ lat: Double,
    _ lon: Double,
    coastal: Bool = false,
    specialty: Specialty? = nil,
    owner: Faction? = nil,
    building: Building = .none
) -> Site {
    Site(
        id: id, name: name, lat: lat, lon: lon,
        isCoastal: coastal, specialty: specialty,
        owner: owner, building: building
    )
}

private func land(_ a: String, _ b: String) -> Road { Road(a: a, b: b, kind: .land) }
private func sea(_ a: String, _ b: String) -> Road { Road(a: a, b: b, kind: .sea) }

extension Scenario {
    /// Vers 1536 : les Portugais viennent de s'établir à Diu et Bassein,
    /// Babur a fondé l'empire moghol, Vijayanagara est encore puissant.
    static let estadoDaIndia1536 = Scenario(
        name: "L'Estado da Índia naissant",
        startYear: 1536,
        sites: [
            // Portugal
            site("goa", "Goa", 15.50, 73.83, coastal: true, specialty: .horses, owner: .portugal, building: .city),
            site("diu", "Diu", 20.71, 70.99, coastal: true, owner: .portugal, building: .fortress),
            site("bassein", "Bassein", 19.35, 72.82, coastal: true, owner: .portugal, building: .fort),
            site("bombaim", "Bombaim", 18.95, 72.83, coastal: true, owner: .portugal, building: .village),
            site("chaul", "Chaul", 18.55, 72.93, coastal: true, owner: .portugal, building: .fort),
            site("cochin", "Cochin", 9.97, 76.27, coastal: true, specialty: .spices, owner: .portugal, building: .fort),
            site("colombo", "Colombo", 6.93, 79.85, coastal: true, specialty: .spices, owner: .portugal, building: .tradingPost),
            site("sao_tome", "São Tomé", 13.03, 80.27, coastal: true, specialty: .cotton, owner: .portugal, building: .tradingPost),

            // Empire moghol
            site("delhi", "Delhi", 28.61, 77.21, owner: .mughals, building: .city),
            site("agra", "Agra", 27.18, 78.02, owner: .mughals, building: .city),
            site("lahore", "Lahore", 31.55, 74.34, owner: .mughals, building: .town),
            site("lucknow", "Lucknow", 26.85, 80.95, owner: .mughals, building: .village),
            site("kabul", "Kaboul", 34.53, 69.17, specialty: .horses, owner: .mughals, building: .fort),
            site("kandahar", "Kandahar", 31.63, 65.71, specialty: .horses, owner: .mughals, building: .fort),

            // Sultanat du Gujarat
            site("ahmedabad", "Ahmedabad", 23.02, 72.57, owner: .gujarat, building: .city),
            site("surat", "Surat", 21.17, 72.83, coastal: true, specialty: .cotton, owner: .gujarat, building: .town),
            site("cambay", "Cambay", 22.31, 72.62, coastal: true, specialty: .cotton, owner: .gujarat, building: .village),

            // Sultanat du Bengale
            site("gaur", "Gaur", 24.87, 88.13, specialty: .silk, owner: .bengal, building: .city),
            site("dhaka", "Dacca", 23.81, 90.41, specialty: .cotton, owner: .bengal, building: .village),

            // Sultanats du Deccan
            site("bijapur", "Bijapur", 16.83, 75.72, owner: .deccan, building: .city),
            site("golconda", "Golconda", 17.38, 78.40, specialty: .gems, owner: .deccan, building: .town),
            site("ahmednagar", "Ahmednagar", 19.09, 74.74, owner: .deccan, building: .town),
            site("bidar", "Bidar", 17.91, 77.52, owner: .deccan, building: .fort),

            // Vijayanagara
            site("hampi", "Vijayanagara", 15.34, 76.46, owner: .vijayanagara, building: .city),
            site("srirangapatna", "Srirangapatna", 12.42, 76.69, owner: .vijayanagara, building: .town),
            site("madurai", "Madurai", 9.92, 78.12, owner: .vijayanagara, building: .town),
            site("bangalore", "Bangalore", 12.97, 77.59, owner: .vijayanagara, building: .village),

            // Sites encore libres
            site("peshawar", "Peshawar", 34.01, 71.58, owner: nil),
            site("herat", "Hérat", 34.34, 62.20, specialty: .silk),
            site("multan", "Multan", 30.20, 71.47),
            site("thatta", "Thatta", 24.75, 67.92, coastal: true),
            site("ujjain", "Ujjain", 23.18, 75.78),
            site("nagpur", "Nagpur", 21.15, 79.09),
            site("pune", "Pune", 18.52, 73.86),
            site("patna", "Patna", 25.59, 85.14, specialty: .saltpetre),
            site("benares", "Bénarès", 25.32, 83.00),
            site("satgaon", "Satgaon", 22.95, 88.40, coastal: true, specialty: .silk),
            site("chittagong", "Chittagong", 22.34, 91.83, coastal: true),
            site("puri", "Puri", 19.81, 85.83, coastal: true),
            site("masulipatnam", "Masulipatnam", 16.18, 81.14, coastal: true, specialty: .cotton),
            site("pulicat", "Pulicat", 13.42, 80.32, coastal: true, specialty: .cotton),
            site("pondichery", "Pondichéry", 11.93, 79.83, coastal: true),
            site("nagapattinam", "Nagapattinam", 10.77, 79.84, coastal: true, specialty: .cotton),
            site("quilon", "Quilon", 8.89, 76.60, coastal: true, specialty: .spices),
            site("calicut", "Calicut", 11.25, 75.78, coastal: true, specialty: .spices),
        ],
        roads: [
            // Nord-ouest
            land("kabul", "peshawar"), land("kabul", "kandahar"), land("kandahar", "herat"),
            land("kandahar", "multan"), land("peshawar", "lahore"), land("lahore", "multan"),
            land("lahore", "delhi"), land("multan", "thatta"),
            // Plaine indo-gangétique
            land("delhi", "agra"), land("agra", "lucknow"), land("lucknow", "benares"),
            land("benares", "patna"), land("patna", "gaur"), land("gaur", "dhaka"),
            land("gaur", "satgaon"), land("dhaka", "chittagong"), land("satgaon", "puri"),
            // Gujarat et Malwa
            land("agra", "ujjain"), land("ujjain", "ahmedabad"), land("ahmedabad", "cambay"),
            land("cambay", "surat"), land("diu", "cambay"), land("ujjain", "nagpur"),
            land("ujjain", "ahmednagar"),
            // Côte ouest et Deccan
            land("surat", "bassein"), land("bassein", "bombaim"), land("bombaim", "chaul"),
            land("bombaim", "pune"), land("pune", "ahmednagar"), land("ahmednagar", "bijapur"),
            land("ahmednagar", "bidar"), land("bijapur", "bidar"), land("bijapur", "goa"),
            land("bijapur", "hampi"), land("bidar", "golconda"), land("golconda", "nagpur"),
            land("golconda", "masulipatnam"), land("golconda", "hampi"), land("hampi", "goa"),
            // Sud
            land("hampi", "bangalore"), land("bangalore", "srirangapatna"),
            land("srirangapatna", "calicut"), land("goa", "calicut"), land("calicut", "cochin"),
            land("cochin", "quilon"), land("quilon", "madurai"), land("bangalore", "sao_tome"),
            land("sao_tome", "pulicat"), land("sao_tome", "pondichery"),
            land("pondichery", "nagapattinam"), land("nagapattinam", "madurai"),
            land("puri", "masulipatnam"), land("masulipatnam", "pulicat"),
            // Routes maritimes
            sea("diu", "goa"), sea("goa", "cochin"), sea("cochin", "colombo"),
            sea("colombo", "nagapattinam"), sea("nagapattinam", "sao_tome"),
            sea("masulipatnam", "sao_tome"), sea("thatta", "diu"), sea("satgaon", "chittagong"),
        ],
        startingTreasury: 300
    )
}
