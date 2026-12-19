import CoreGraphics

/// Projection simple : latitude/longitude -> carte normalisée (0...1 en x et en y).
enum MapProjection {
    static let lonMin = 60.0
    static let lonMax = 95.0
    static let latMin = 4.0
    static let latMax = 38.0

    /// Largeur / hauteur de la carte.
    static let aspect: CGFloat = CGFloat((lonMax - lonMin) / (latMax - latMin))

    static func project(lat: Double, lon: Double) -> CGPoint {
        CGPoint(
            x: (lon - lonMin) / (lonMax - lonMin),
            y: (latMax - lat) / (latMax - latMin)
        )
    }
}

/// Contours très simplifiés de l'Asie du Sud (à affiner plus tard).
enum Geography {
    /// (latitude, longitude), dans le sens horaire depuis le coin nord-ouest.
    static let mainland: [(Double, Double)] = [
        (38.0, 60.0), (38.0, 95.0), (22.0, 95.0), (22.3, 91.8),
        (21.7, 89.5), (21.6, 88.0), (20.5, 87.0), (19.8, 85.8),
        (19.3, 85.0), (17.7, 83.3), (16.2, 81.2), (15.5, 80.1),
        (13.6, 80.2), (13.1, 80.3), (11.9, 79.8), (10.8, 79.85),
        (10.3, 79.9), (9.3, 79.3), (8.1, 77.5), (8.9, 76.6),
        (10.0, 76.25), (11.25, 75.7), (12.9, 74.8), (14.8, 74.1),
        (15.5, 73.8), (16.9, 73.3), (18.5, 72.9), (19.0, 72.8),
        (20.4, 72.8), (21.2, 72.8), (20.7, 70.9), (21.6, 69.7),
        (22.3, 69.0), (23.0, 68.6), (24.0, 68.0), (24.8, 66.9),
        (25.3, 61.5), (25.2, 60.0),
    ]

    static let ceylon: [(Double, Double)] = [
        (9.8, 80.2), (8.5, 81.3), (7.7, 81.7), (6.0, 80.6),
        (6.9, 79.85), (8.0, 79.8), (9.0, 79.9),
    ]

    static let polygons: [[CGPoint]] = [mainland, ceylon].map { outline in
        outline.map { MapProjection.project(lat: $0.0, lon: $0.1) }
    }

    static func isLand(_ p: CGPoint) -> Bool {
        polygons.contains { contains($0, p) }
    }

    /// Test « point dans polygone » (lancer de rayon).
    private static func contains(_ polygon: [CGPoint], _ p: CGPoint) -> Bool {
        var inside = false
        var j = polygon.count - 1
        for i in 0..<polygon.count {
            let a = polygon[i]
            let b = polygon[j]
            if (a.y > p.y) != (b.y > p.y),
               p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x {
                inside.toggle()
            }
            j = i
        }
        return inside
    }
}
