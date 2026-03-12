import json

def evaluate_rules(data):

    with open("configs/rules.json") as f:
        rules = json.load(f)

    rule = rules[data["type"]][0]

    score = data["credit_score"]

    if score < rule["reject_below"]:
        return "REJECT"

    if score < rule["manual_below"]:
        return "MANUAL"

    return "PASS"