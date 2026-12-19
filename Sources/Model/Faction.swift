import SwiftUI

/// Les puissances présentes sur la carte. Cette liste dépendra de la période
/// (compagnies des Indes, Marathes, Sikhs, Russie… viendront avec les autres époques).
enum Faction: String, CaseIterable, Identifiable, Hashable {
    case portugal
    case mughals
    case gujarat
    case bengal
    case deccan
    case vijayanagara

    var id: String { rawValue }

    var name: String {
        switch self {
        case .portugal: "Portugal"
        case .mughals: "Empire moghol"
        case .gujarat: "Sultanat du Gujarat"
        case .bengal: "Sultanat du Bengale"
        case .deccan: "Sultanats du Deccan"
        case .vijayanagara: "Vijayanagara"
        }
    }

    var color: Color {
        switch self {
        case .portugal: Color(red: 0.12, green: 0.35, blue: 0.80)
        case .mughals: Color(red: 0.10, green: 0.55, blue: 0.30)
        case .gujarat: Color(red: 0.85, green: 0.68, blue: 0.10)
        case .bengal: Color(red: 0.55, green: 0.25, blue: 0.65)
        case .deccan: Color(red: 0.80, green: 0.25, blue: 0.20)
        case .vijayanagara: Color(red: 0.00, green: 0.60, blue: 0.65)
        }
    }
}
