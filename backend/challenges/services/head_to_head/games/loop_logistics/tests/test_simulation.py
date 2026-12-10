"""
Loop Logistics simulation and component tests.

Tests:
- Delivery creation and route assignment.
- Vehicle dispatch and movement.
- Resource reservation and delivery.
- Resource release.
- Scoring calculations.
- Complete simulation execution.
"""

import unittest

from ..simulation import LoopLogisticsSimulator
from ..network import LogisticsNetwork
from ..delivery import LogisticsDelivery
from ..resource_manager import LogisticsResourceManager
from ..scoring import LogisticsScoring


class TestLogisticsDelivery(unittest.TestCase):

    def setUp(self):
        self.network = LogisticsNetwork.create(
            nodes={
                "warehouse": {
                    "id": "warehouse",
                    "type": "materials",
                    "position": [0, 0],
                },
                "factory": {
                    "id": "factory",
                    "type": "technology",
                    "position": [4, 0],
                },
            },
            connections=[],
        )

        LogisticsNetwork.add_connection(
            network=self.network,
            source="warehouse",
            target="factory",
            connection_capacity=5,
        )

        self.deliveries = []

    def test_create_delivery(self):
        success, delivery = LogisticsDelivery.create(
            deliveries=self.deliveries,
            source="warehouse",
            destination="factory",
            resource_id="materials",
            quantity=5,
        )

        self.assertTrue(success)
        self.assertIsInstance(delivery, dict)
        self.assertEqual(delivery["source"], "warehouse")
        self.assertEqual(delivery["destination"], "factory")
        self.assertEqual(delivery["quantity"], 5)
        self.assertEqual(
            delivery["status"],
            LogisticsDelivery.STATUS_PENDING,
        )

    def test_reject_delivery_with_same_source_and_destination(self):
        success, error = LogisticsDelivery.create(
            deliveries=self.deliveries,
            source="warehouse",
            destination="warehouse",
            resource_id="materials",
            quantity=5,
        )

        self.assertFalse(success)
        self.assertIsInstance(error, str)

    def test_assign_route(self):
        success, delivery = LogisticsDelivery.create(
            deliveries=self.deliveries,
            source="warehouse",
            destination="factory",
            resource_id="materials",
            quantity=5,
        )

        self.assertTrue(success)

        success, result = LogisticsDelivery.assign_route(
            deliveries=self.deliveries,
            delivery_id=delivery["id"],
            network=self.network,
        )

        self.assertTrue(success)
        self.assertEqual(
            result["route"],
            ["warehouse", "factory"],
        )

    def test_dispatch_and_complete_delivery(self):
        success, delivery = LogisticsDelivery.create(
            deliveries=self.deliveries,
            source="warehouse",
            destination="factory",
            resource_id="materials",
            quantity=5,
        )

        self.assertTrue(success)

        success, _ = LogisticsDelivery.assign_route(
            deliveries=self.deliveries,
            delivery_id=delivery["id"],
            network=self.network,
        )

        self.assertTrue(success)

        success, result = LogisticsDelivery.dispatch(
            deliveries=self.deliveries,
            delivery_id=delivery["id"],
            network=self.network,
            vehicle_id="vehicle_1",
        )

        self.assertTrue(success)
        self.assertEqual(
            result["status"],
            LogisticsDelivery.STATUS_DISPATCHED,
        )

        success, movement = LogisticsDelivery.advance_vehicle(
            deliveries=self.deliveries,
            delivery_id=delivery["id"],
            network=self.network,
        )

        self.assertTrue(success)
        self.assertTrue(movement["completed"])
        self.assertEqual(
            movement["status"],
            LogisticsDelivery.STATUS_DELIVERED,
        )


class TestLogisticsResources(unittest.TestCase):

    def setUp(self):
        self.resources = LogisticsResourceManager.create(
            station_ids=["warehouse", "factory"],
        )

        LogisticsResourceManager.add_resource(
            state=self.resources,
            station_id="warehouse",
            resource_id="materials",
            quantity=20,
        )

    def test_reserve_resources(self):
        success, reservation = (
            LogisticsResourceManager.reserve_for_delivery(
                state=self.resources,
                delivery_id="delivery_1",
                source="warehouse",
                destination="factory",
                resource_id="materials",
                quantity=5,
            )
        )

        self.assertTrue(success)
        self.assertEqual(reservation["quantity"], 5)

        self.assertEqual(
            LogisticsResourceManager.get_quantity(
                self.resources,
                "warehouse",
                "materials",
            ),
            15,
        )

    def test_complete_resource_transfer(self):
        LogisticsResourceManager.reserve_for_delivery(
            state=self.resources,
            delivery_id="delivery_1",
            source="warehouse",
            destination="factory",
            resource_id="materials",
            quantity=5,
        )

        success, result = (
            LogisticsResourceManager.complete_delivery(
                state=self.resources,
                delivery_id="delivery_1",
            )
        )

        self.assertTrue(success)
        self.assertEqual(result["quantity_delivered"], 5)

        self.assertEqual(
            LogisticsResourceManager.get_quantity(
                self.resources,
                "factory",
                "materials",
            ),
            5,
        )

    def test_release_resource_reservation(self):
        LogisticsResourceManager.reserve_for_delivery(
            state=self.resources,
            delivery_id="delivery_1",
            source="warehouse",
            destination="factory",
            resource_id="materials",
            quantity=5,
        )

        success, result = (
            LogisticsResourceManager.release_reservation(
                state=self.resources,
                delivery_id="delivery_1",
            )
        )

        self.assertTrue(success)
        self.assertEqual(result["quantity_returned"], 5)

        self.assertEqual(
            LogisticsResourceManager.get_quantity(
                self.resources,
                "warehouse",
                "materials",
            ),
            20,
        )

    def test_prevent_duplicate_reservation(self):
        LogisticsResourceManager.reserve_for_delivery(
            state=self.resources,
            delivery_id="delivery_1",
            source="warehouse",
            destination="factory",
            resource_id="materials",
            quantity=5,
        )

        success, error = (
            LogisticsResourceManager.reserve_for_delivery(
                state=self.resources,
                delivery_id="delivery_1",
                source="warehouse",
                destination="factory",
                resource_id="materials",
                quantity=5,
            )
        )

        self.assertFalse(success)
        self.assertIsInstance(error, str)

    def test_reject_insufficient_resources(self):
        success, error = (
            LogisticsResourceManager.reserve_for_delivery(
                state=self.resources,
                delivery_id="delivery_2",
                source="warehouse",
                destination="factory",
                resource_id="materials",
                quantity=100,
            )
        )

        self.assertFalse(success)
        self.assertIsInstance(error, str)


class TestLogisticsScoring(unittest.TestCase):

    def test_calculate_score(self):
        result = LogisticsScoring.calculate_score(
            completed_deliveries=2,
            on_time_deliveries=2,
            objective_points=50,
            connection_count=2,
            connection_budget=8,
            total_distance=8,
            congestion_events=0,
        )

        self.assertIsInstance(result, dict)
        self.assertIn("score", result)
        self.assertIn("breakdown", result)

        self.assertEqual(result["score"], 392)

    def test_reject_more_on_time_deliveries_than_completed(self):
        with self.assertRaises(ValueError):
            LogisticsScoring.calculate_score(
                completed_deliveries=1,
                on_time_deliveries=2,
            )

    def test_reject_connection_count_above_budget(self):
        with self.assertRaises(ValueError):
            LogisticsScoring.calculate_score(
                connection_count=5,
                connection_budget=2,
            )

    def test_reject_negative_delivery_count(self):
        with self.assertRaises(ValueError):
            LogisticsScoring.calculate_score(
                completed_deliveries=-1,
            )


class TestLoopLogisticsSimulation(unittest.TestCase):

    def test_default_simulation_completes_for_both_players(self):
        result = LoopLogisticsSimulator.run()

        self.assertEqual(
            result["simulation"],
            "loop_logistics",
        )

        self.assertEqual(result["player_count"], 2)

        self.assertEqual(
            result["summary"]["successful_players"],
            2,
        )

        self.assertTrue(
            result["summary"]["all_players_completed"],
        )

    def test_simulation_supports_multiple_players(self):
        result = LoopLogisticsSimulator.run(
            player_count=4,
        )

        self.assertEqual(result["player_count"], 4)
        self.assertEqual(len(result["results"]), 4)

        self.assertEqual(
            result["summary"]["successful_players"],
            4,
        )

    def test_simulation_rejects_invalid_player_count(self):
        with self.assertRaises(ValueError):
            LoopLogisticsSimulator.run(
                player_count=0,
            )

    def test_simulation_rejects_invalid_connection_budget(self):
        challenge = {
            "nodes": {
                "warehouse": {
                    "id": "warehouse",
                    "type": "materials",
                    "position": [0, 0],
                },
                "factory": {
                    "id": "factory",
                    "type": "technology",
                    "position": [4, 0],
                },
            },
            "objectives": [
                {
                    "id": "objective_1",
                    "source": "warehouse",
                    "destination": "factory",
                    "resource_id": "materials",
                    "quantity": 5,
                },
            ],
            "connection_budget": -1,
        }

        with self.assertRaises(ValueError):
            LoopLogisticsSimulator.run(
                challenge=challenge,
            )


if __name__ == "__main__":
    unittest.main()