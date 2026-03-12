import json

def load_workflow(type):

    with open("configs/workflow.json") as f:
        wf = json.load(f)

    return wf[type]