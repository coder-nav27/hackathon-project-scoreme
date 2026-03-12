import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from config_loader import load_workflow
from rule_engine import evaluate_rules
from external_service import call_external
from state_manager import update_state
from logger import log_decision

class WorkflowEngine:

    def execute(self, data):

        workflow = load_workflow(data["type"])

        state = "RECEIVED"
        update_state(data, state)

        for stage in workflow["stages"]:

            if stage == "validate":
                if "credit_score" not in data:
                    return {"status": "FAILED", "reason": "Invalid Input"}

            if stage == "rule_check":
                decision = evaluate_rules(data)

                if decision == "REJECT":
                    update_state(data, "REJECTED")
                    log_decision(data, decision)
                    return {"status": "REJECTED"}

                if decision == "MANUAL":
                    update_state(data, "MANUAL_REVIEW")
                    return {"status": "MANUAL REVIEW"}

            if stage == "external_check":
                res = call_external(data)

                if not res:
                    update_state(data, "RETRYING")
                    return {"status": "RETRY"}

            if stage == "decision":
                update_state(data, "APPROVED")
                log_decision(data, "APPROVED")
                return {"status": "APPROVED"}