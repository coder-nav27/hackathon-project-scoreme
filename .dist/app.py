from flask import Flask, request, jsonify
from workflow_engine import WorkflowEngine
from idempotency import check_duplicate

app = Flask(__name__)
engine = WorkflowEngine()

@app.route("/process", methods=["POST"])
def process():
    data = request.json

    dup = check_duplicate(data)
    if dup:
        return jsonify({"message": "Duplicate Request", "result": dup})

    result = engine.execute(data)
    return jsonify(result)

if __name__ == "__main__":
    app.run(debug=True)