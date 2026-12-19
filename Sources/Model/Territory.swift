import Foundation
import CoreGraphics

/// Grille de contrôle du territoire : chaque case de terre appartient (ou non) à une puissance.
struct TerritoryGrid {
    let columns: Int
    let rows: Int
    var owners: [Faction?]

    subscript(col: Int, row: Int) -> Faction? {
        owners[row * columns + col]
    }

    func cellCount(of faction: Faction) -> Int {
        owners.reduce(0) { $0 + ($1 == faction ? 1 : 0) }
    }
}

/// Le territoire découle du contrôle des villes :
/// chaque case revient à la ville dont elle est la plus proche *relativement à son rayon d'influence*.
/// Une grande ville ou une forteresse « pèse » donc plus qu'un village.
/// Hors du rayon de toute ville, la case n'appartient à personne.
enum Territory {
    static let columns = 100
    static let rows = 96

    static let landMask: [Bool] = {
        var mask = [Bool](repeating: false, count: columns * rows)
        for row in 0..<rows {
            for col in 0..<columns {
                let p = CGPoint(
                    x: (CGFloat(col) + 0.5) / CGFloat(columns),
                    y: (CGFloat(row) + 0.5) / CGFloat(rows)
                )
                mask[row * columns + col] = Geography.isLand(p)
            }
        }
        return mask
    }()

    static let landCellCount: Int = landMask.reduce(0) { $0 + ($1 ? 1 : 0) }

    static func compute(sites: [Site]) -> TerritoryGrid {
        let owned = sites.filter { $0.owner != nil }
        var owners = [Faction?](repeating: nil, count: columns * rows)

        for row in 0..<rows {
            for col in 0..<columns {
                let index = row * columns + col
                guard landMask[index] else { continue }
                let x = (CGFloat(col) + 0.5) / CGFloat(columns)
                let y = (CGFloat(row) + 0.5) / CGFloat(rows)

                var best: CGFloat = 1.0
                for site in owned {
                    let p = site.position
                    let d = hypot(x - p.x, y - p.y) / site.building.influenceRadius
                    if d < best {
                        best = d
                        owners[index] = site.owner
                    }
                }
            }
        }
        return TerritoryGrid(columns: columns, rows: rows, owners: owners)
    }
}
