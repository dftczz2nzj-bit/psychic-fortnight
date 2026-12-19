import SwiftUI

struct SitePanel: View {
    @Bindable var game: GameState
    let site: Site

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Image(systemName: site.building.systemImage)
                    .foregroundStyle(site.owner?.color ?? .gray)
                VStack(alignment: .leading, spacing: 2) {
                    Text(site.name).font(.headline)
                    Text(site.building.name).font(.subheadline).foregroundStyle(.secondary)
                }
                Spacer()
                Button {
                    game.selectedSiteID = nil
                } label: {
                    Image(systemName: "xmark.circle.fill").foregroundStyle(.secondary)
                }
            }

            HStack(spacing: 6) {
                Circle().fill(site.owner?.color ?? .gray).frame(width: 10, height: 10)
                Text(site.owner?.name ?? "Site libre")
            }
            .font(.subheadline)

            Text(details).font(.footnote).foregroundStyle(.secondary)

            let neighbors = game.neighbors(of: site.id).map(\.name).joined(separator: ", ")
            if !neighbors.isEmpty {
                Text("Reliée à : \(neighbors)").font(.footnote).foregroundStyle(.secondary)
            }

            actions
        }
        .padding(14)
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 16))
        .padding(.horizontal, 12)
    }

    private var details: String {
        var parts: [String] = []
        if let category = site.building.category { parts.append(category.name) }
        parts.append("Revenu \(site.netIncome >= 0 ? "+" : "")\(site.netIncome)")
        if site.building.defense > 0 { parts.append("Défense \(site.building.defense)") }
        if let specialty = site.specialty { parts.append("Spécialité : \(specialty.name)") }
        if site.isCoastal { parts.append("Côtier") }
        return parts.joined(separator: " · ")
    }

    @ViewBuilder
    private var actions: some View {
        if site.owner == game.player {
            let options = site.building.upgrades(coastal: site.isCoastal)
            if options.isEmpty {
                Text("Rien à construire de plus ici.").font(.footnote)
            } else {
                ForEach(options, id: \.self) { option in
                    Button {
                        game.build(option, at: site.id)
                    } label: {
                        HStack {
                            Image(systemName: option.systemImage)
                            Text(option.name)
                            Spacer()
                            Text("\(option.cost) or")
                        }
                    }
                    .buttonStyle(.bordered)
                    .disabled(!game.canAfford(option.cost))
                }
            }
        } else if site.owner == nil {
            if game.canClaim(site) {
                Button {
                    game.claim(site.id)
                } label: {
                    HStack {
                        Image(systemName: "flag.fill")
                        Text("Revendiquer ce site")
                        Spacer()
                        Text("\(GameState.claimCost) or")
                    }
                }
                .buttonStyle(.borderedProminent)
                .disabled(!game.canAfford(GameState.claimCost))
            } else {
                Text("Pour le revendiquer, il faut une route depuis l'un de tes sites.")
                    .font(.footnote)
            }
        }
    }
}
