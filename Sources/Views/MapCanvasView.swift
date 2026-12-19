import SwiftUI

/// Passage entre la carte normalisée (0...1) et l'écran, avec zoom et déplacement.
struct MapTransform {
    let viewSize: CGSize
    let scale: CGFloat
    let offset: CGSize

    /// La carte remplit l'écran (au moins en hauteur ou en largeur) au zoom 1.
    var mapSize: CGSize {
        let width = max(viewSize.width, viewSize.height * MapProjection.aspect)
        return CGSize(width: width, height: width / MapProjection.aspect)
    }

    func toScreen(_ p: CGPoint) -> CGPoint {
        CGPoint(
            x: viewSize.width / 2 + offset.width + (p.x - 0.5) * mapSize.width * scale,
            y: viewSize.height / 2 + offset.height + (p.y - 0.5) * mapSize.height * scale
        )
    }
}

struct MapCanvasView: View {
    @Bindable var game: GameState

    @State private var scale: CGFloat = 1
    @State private var committedScale: CGFloat = 1
    @State private var offset: CGSize = .zero
    @State private var committedOffset: CGSize = .zero

    private let seaColor = Color(red: 0.62, green: 0.78, blue: 0.88)
    private let landColor = Color(red: 0.93, green: 0.90, blue: 0.80)
    private let coastColor = Color(red: 0.45, green: 0.38, blue: 0.28)

    var body: some View {
        GeometryReader { geo in
            let transform = MapTransform(viewSize: geo.size, scale: scale, offset: offset)

            Canvas { context, _ in
                draw(in: &context, transform: transform)
            }
            .background(seaColor)
            .gesture(panAndZoom)
            .simultaneousGesture(
                SpatialTapGesture().onEnded { value in
                    game.selectedSiteID = nearestSiteID(to: value.location, transform: transform)
                }
            )
        }
    }

    // MARK: Gestes

    private var panAndZoom: some Gesture {
        DragGesture()
            .onChanged { value in
                offset = CGSize(
                    width: committedOffset.width + value.translation.width,
                    height: committedOffset.height + value.translation.height
                )
            }
            .onEnded { _ in committedOffset = offset }
            .simultaneously(
                with: MagnifyGesture()
                    .onChanged { value in
                        scale = min(max(committedScale * value.magnification, 0.7), 6)
                    }
                    .onEnded { _ in committedScale = scale }
            )
    }

    private func nearestSiteID(to point: CGPoint, transform: MapTransform) -> String? {
        var best: (id: String, distance: CGFloat)?
        for site in game.sites {
            let p = transform.toScreen(site.position)
            let d = hypot(p.x - point.x, p.y - point.y)
            if d <= 30, d < (best?.distance ?? .infinity) {
                best = (site.id, d)
            }
        }
        return best?.id
    }

    // MARK: Dessin

    private func draw(in context: inout GraphicsContext, transform t: MapTransform) {
        // Terres
        var landPath = Path()
        for polygon in Geography.polygons {
            guard let first = polygon.first else { continue }
            landPath.move(to: t.toScreen(first))
            for p in polygon.dropFirst() { landPath.addLine(to: t.toScreen(p)) }
            landPath.closeSubpath()
        }
        context.fill(landPath, with: .color(landColor))

        // Territoires
        if game.showTerritory {
            var layer = context
            layer.clip(to: landPath)
            let grid = game.territory
            let cellWidth = t.mapSize.width * t.scale / CGFloat(grid.columns)
            let cellHeight = t.mapSize.height * t.scale / CGFloat(grid.rows)
            var paths: [Faction: Path] = [:]
            for row in 0..<grid.rows {
                for col in 0..<grid.columns {
                    guard let faction = grid[col, row] else { continue }
                    let origin = t.toScreen(CGPoint(
                        x: CGFloat(col) / CGFloat(grid.columns),
                        y: CGFloat(row) / CGFloat(grid.rows)
                    ))
                    paths[faction, default: Path()].addRect(
                        CGRect(x: origin.x - 0.5, y: origin.y - 0.5, width: cellWidth + 1, height: cellHeight + 1)
                    )
                }
            }
            for (faction, path) in paths {
                layer.fill(path, with: .color(faction.color.opacity(0.35)))
            }
        }

        context.stroke(landPath, with: .color(coastColor), lineWidth: 1.2)

        // Routes
        for road in game.roads {
            guard let a = game.site(road.a), let b = game.site(road.b) else { continue }
            var line = Path()
            line.move(to: t.toScreen(a.position))
            line.addLine(to: t.toScreen(b.position))
            switch road.kind {
            case .land:
                let color: Color = (a.owner != nil && a.owner == b.owner)
                    ? a.owner!.color.opacity(0.9)
                    : Color(white: 0.35, opacity: 0.6)
                context.stroke(line, with: .color(color), lineWidth: 2)
            case .sea:
                context.stroke(
                    line,
                    with: .color(Color.blue.opacity(0.5)),
                    style: StrokeStyle(lineWidth: 1.5, dash: [5, 4])
                )
            }
        }

        // Emplacements
        for site in game.sites {
            let center = t.toScreen(site.position)
            let r = site.building.markerRadius
            let rect = CGRect(x: center.x - r, y: center.y - r, width: 2 * r, height: 2 * r)
            let isSelected = site.id == game.selectedSiteID

            if isSelected {
                context.stroke(Path(ellipseIn: rect.insetBy(dx: -4, dy: -4)), with: .color(.white), lineWidth: 3)
                context.stroke(Path(ellipseIn: rect.insetBy(dx: -4, dy: -4)), with: .color(.black), lineWidth: 1)
            }
            context.fill(Path(ellipseIn: rect), with: .color(site.owner?.color ?? .gray))
            context.stroke(Path(ellipseIn: rect), with: .color(.white), lineWidth: 1.5)

            var icon = context.resolve(Image(systemName: site.building.systemImage))
            icon.shading = .color(.white)
            context.draw(icon, at: center)

            if t.scale >= 1.3 || isSelected {
                context.draw(
                    Text(site.name)
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundColor(.black),
                    at: CGPoint(x: center.x, y: center.y + r + 2),
                    anchor: .top
                )
            }
        }
    }
}
