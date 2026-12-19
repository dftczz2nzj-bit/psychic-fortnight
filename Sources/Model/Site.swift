import CoreGraphics

/// Spécialité locale : donne un bonus aux comptoirs et aux ports.
enum Specialty: String, Hashable {
    case spices, cotton, silk, horses, gems, saltpetre

    var name: String {
        switch self {
        case .spices: "Épices"
        case .cotton: "Coton"
        case .silk: "Soie"
        case .horses: "Chevaux"
        case .gems: "Gemmes"
        case .saltpetre: "Salpêtre"
        }
    }

    var tradeBonus: Int {
        switch self {
        case .spices: 4
        case .cotton, .silk, .gems, .saltpetre: 3
        case .horses: 2
        }
    }
}

/// Un emplacement de la carte : une ville ou un site stratégique.
struct Site: Identifiable, Hashable {
    let id: String
    let name: String
    let lat: Double
    let lon: Double
    let isCoastal: Bool
    let specialty: Specialty?
    var owner: Faction?
    var building: Building

    var position: CGPoint { MapProjection.project(lat: lat, lon: lon) }

    var netIncome: Int {
        var total = building.income
        if building.isTrade, let specialty { total += specialty.tradeBonus }
        return total
    }
}

struct Road: Identifiable, Hashable {
    enum Kind { case land, sea }

    let a: String
    let b: String
    let kind: Kind

    var id: String { "\(a)-\(b)" }
}
