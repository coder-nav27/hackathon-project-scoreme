def log_decision(data, decision):

    with open("audit.log", "a") as f:
        f.write(str(data) + " -> " + decision + "\n")