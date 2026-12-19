import XCTest
@testable import Indes

final class MapDataTests: XCTestCase {
    let scenario = Scenario.estadoDaIndia1536

    func testSiteIDsAreUnique() {
        let ids = scenario.sites.map(\.id)
        XCTAssertEqual(ids.count, Set(ids).count)
    }

    func testRoadsReferenceExistingSites() {
        let ids = Set(scenario.sites.map(\.id))
        for road in scenario.roads {
            XCTAssertTrue(ids.contains(road.a), "Site inconnu : \(road.a)")
            XCTAssertTrue(ids.contains(road.b), "Site inconnu : \(road.b)")
        }
    }

    func testInlandSitesAreOnLand() {
        for site in scenario.sites where !site.isCoastal {
            XCTAssertTrue(Geography.isLand(site.position), "\(site.name) est en mer")
        }
    }

    func testEverySiteIsConnected() {
        let game = GameState()
        for site in scenario.sites {
            XCTAssertFalse(game.neighbors(of: site.id).isEmpty, "\(site.name) n'a aucune route")
        }
    }

    func testOwnedSitesControlTheirNeighbourhood() {
        let game = GameState()
        XCTAssertGreaterThan(game.territoryShare(of: .portugal), 0)
        XCTAssertGreaterThan(game.territoryShare(of: .mughals), 0)
    }

    func testUpgradingGrowsTerritory() {
        let game = GameState()
        game.player = .portugal
        let before = game.territory.cellCount(of: .portugal)
        XCTAssertTrue(game.build(.town, at: "bombaim"))
        XCTAssertGreaterThan(game.territory.cellCount(of: .portugal), before)
    }

    func testCannotBuildOnEnemySite() {
        let game = GameState()
        game.player = .portugal
        XCTAssertFalse(game.build(.town, at: "lucknow"))
    }

    func testClaimNeedsRoadFromOwnedSite() {
        let game = GameState()
        game.player = .mughals
        XCTAssertTrue(game.claim("peshawar"))   // relié à Kaboul et Lahore
        XCTAssertFalse(game.claim("puri"))      // aucune route depuis un site moghol
    }
}
