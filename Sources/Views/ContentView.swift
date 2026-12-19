import SwiftUI

struct ContentView: View {
    @State private var game = GameState()

    var body: some View {
        MapCanvasView(game: game)
            .ignoresSafeArea()
            .overlay(alignment: .top) { HUDView(game: game) }
            .safeAreaInset(edge: .bottom) {
                VStack(spacing: 8) {
                    if let site = game.selectedSite {
                        SitePanel(game: game, site: site)
                    }
                    Button {
                        game.endTurn()
                    } label: {
                        Label("Fin du tour · \(game.year)", systemImage: "hourglass")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .padding(.horizontal, 12)
                }
                .padding(.bottom, 6)
            }
    }
}

struct HUDView: View {
    @Bindable var game: GameState

    var body: some View {
        VStack(spacing: 6) {
            HStack {
                Menu {
                    Picker("Camp", selection: $game.player) {
                        ForEach(Faction.allCases) { faction in
                            Text(faction.name).tag(faction)
                        }
                    }
                } label: {
                    HStack(spacing: 6) {
                        Circle().fill(game.player.color).frame(width: 12, height: 12)
                        Text(game.player.name).fontWeight(.semibold)
                        Image(systemName: "chevron.down").font(.caption)
                    }
                }

                Spacer()

                Toggle(isOn: $game.showTerritory) {
                    Image(systemName: "map")
                }
                .toggleStyle(.button)
            }

            HStack {
                let gold = game.treasury[game.player] ?? 0
                let income = game.income(of: game.player)
                let share = Int((game.territoryShare(of: game.player) * 100).rounded())
                Text("An \(game.year)")
                Spacer()
                Text("Or \(gold) (\(income >= 0 ? "+" : "")\(income)/tour)")
                Spacer()
                Text("Territoire \(share) %")
            }
            .font(.footnote.monospacedDigit())
        }
        .padding(10)
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14))
        .padding(.horizontal, 12)
        .padding(.top, 4)
    }
}
