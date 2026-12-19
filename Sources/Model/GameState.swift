import Foundation
import Observation

@Observable
final class GameState {
    var sites: [Site]
    let roads: [Road]
    var treasury: [Faction: Int]
    var player: Faction = .portugal
    var year: Int
    var turn: Int = 1
    var selectedSiteID: String?
    var showTerritory: Bool = true
    private(set) var territory: TerritoryGrid

    static let claimCost = 60

    init(scenario: Scenario = .estadoDaIndia1536) {
        sites = scenario.sites
        roads = scenario.roads
        year = scenario.startYear
        treasury = Dictionary(uniqueKeysWithValues: Faction.allCases.map { ($0, scenario.startingTreasury) })
        territory = Territory.compute(sites: scenario.sites)
    }

    // MARK: Lecture

    func site(_ id: String) -> Site? {
        sites.first { $0.id == id }
    }

    var selectedSite: Site? {
        selectedSiteID.flatMap { site($0) }
    }

    func neighbors(of id: String) -> [Site] {
        roads.compactMap { road in
            if road.a == id { return site(road.b) }
            if road.b == id { return site(road.a) }
            return nil
        }
    }

    func income(of faction: Faction) -> Int {
        sites.filter { $0.owner == faction }.reduce(0) { $0 + $1.netIncome }
    }

    func territoryShare(of faction: Faction) -> Double {
        guard Territory.landCellCount > 0 else { return 0 }
        return Double(territory.cellCount(of: faction)) / Double(Territory.landCellCount)
    }

    func canAfford(_ cost: Int) -> Bool {
        (treasury[player] ?? 0) >= cost
    }

    /// Un site libre est revendicable s'il est relié par une route à un site qu'on possède.
    func canClaim(_ site: Site) -> Bool {
        site.owner == nil && neighbors(of: site.id).contains { $0.owner == player }
    }

    // MARK: Actions

    @discardableResult
    func build(_ building: Building, at id: String) -> Bool {
        guard let index = sites.firstIndex(where: { $0.id == id }),
              sites[index].owner == player,
              sites[index].building.upgrades(coastal: sites[index].isCoastal).contains(building),
              canAfford(building.cost)
        else { return false }

        treasury[player, default: 0] -= building.cost
        sites[index].building = building
        refreshTerritory()
        return true
    }

    @discardableResult
    func claim(_ id: String) -> Bool {
        guard let index = sites.firstIndex(where: { $0.id == id }),
              canClaim(sites[index]),
              canAfford(Self.claimCost)
        else { return false }

        treasury[player, default: 0] -= Self.claimCost
        sites[index].owner = player
        refreshTerritory()
        return true
    }

    func endTurn() {
        for faction in Faction.allCases {
            let gain = income(of: faction)
            treasury[faction] = max(0, (treasury[faction] ?? 0) + gain)
        }
        year += 1
        turn += 1
    }

    private func refreshTerritory() {
        territory = Territory.compute(sites: sites)
    }
}
