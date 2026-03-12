import random
import time

def call_external(data):

    time.sleep(1)

    if random.random() < 0.3:
        return False

    return True