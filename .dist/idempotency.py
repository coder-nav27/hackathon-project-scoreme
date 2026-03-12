processed = {}

def check_duplicate(data):

    key = str(data)

    if key in processed:
        return processed[key]

    return None