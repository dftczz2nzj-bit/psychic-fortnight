import SwiftUI

enum BuildingCategory {
    case civil, military, trade

    var name: String {
        switch self {
        case .civil: "Civil"
        case .military: "Militaire"
        case .trade: "Commerce"
        }
    }
}

/// Ce qu'on peut construire sur un emplacement.
///
/// Le choix est volontairement un arbitrage :
/// - le civil rapporte de l'argent mais étend peu le territoire ;
/// - le militaire étend le territoire et défend, mais coûte de l'entretien ;
/// - le commerce (comptoirs, ports) dépend des spécialités locales.
enum Building: String, CaseIterable, Hashable {
    case none
    case village
    case town
    case city
    case tradingPost
    case port
    case fort
    case fortress

    var name: String {
        switch self {
        case .none: "Emplacement vide"
        case .village: "Village"
        case .town: "Ville"
        case .city: "Grande ville"
        case .tradingPost: "Comptoir"
        case .port: "Port"
        case .fort: "Fort"
        case .fortress: "Forteresse"
        }
    }

    var category: BuildingCategory? {
        switch self {
        case .none: nil
        case .village, .town, .city: .civil
        case .tradingPost, .port: .trade
        case .fort, .fortress: .military
        }
    }

    var systemImage: String {
        switch self {
        case .none: "circle"
        case .village: "house.fill"
        case .town: "building.2.fill"
        case .city: "building.columns.fill"
        case .tradingPost: "shippingbox.fill"
        case .port: "ferry.fill"
        case .fort: "shield.fill"
        case .fortress: "shield.lefthalf.filled"
        }
    }

    /// Rayon d'influence sur la carte, en unités normalisées (1 = largeur de la carte).
    var influenceRadius: CGFloat {
        switch self {
        case .none: 0.02
        case .village: 0.05
        case .town: 0.07
        case .city: 0.10
        case .tradingPost: 0.045
        case .port: 0.06
        case .fort: 0.08
        case .fortress: 0.11
        }
    }

    /// Revenu net par tour (l'entretien militaire est négatif).
    var income: Int {
        switch self {
        case .none: 0
        case .village: 3
        case .town: 8
        case .city: 18
        case .tradingPost: 6
        case .port: 12
        case .fort: -2
        case .fortress: -5
        }
    }

    var defense: Int {
        switch self {
        case .none, .village, .tradingPost, .port: 0
        case .town: 1
        case .city: 2
        case .fort: 3
        case .fortress: 6
        }
    }

    var cost: Int {
        switch self {
        case .none: 0
        case .village: 50
        case .town: 120
        case .city: 250
        case .tradingPost: 80
        case .port: 150
        case .fort: 100
        case .fortress: 220
        }
    }

    /// Taille du marqueur sur la carte.
    var markerRadius: CGFloat {
        switch self {
        case .none: 7
        case .village, .tradingPost: 10
        case .town, .port, .fort: 12
        case .city, .fortress: 14
        }
    }

    var isTrade: Bool { category == .trade }

    /// Ce qu'on peut construire ici, depuis l'état actuel.
    func upgrades(coastal: Bool) -> [Building] {
        switch self {
        case .none: [.village, .tradingPost, .fort] + (coastal ? [.port] : [])
        case .village: [.town]
        case .town: [.city]
        case .city: []
        case .tradingPost: coastal ? [.port] : []
        case .port: []
        case .fort: [.fortress]
        case .fortress: []
        }
    }
}
