
import langchain
import os
import sys

with open("debug_info.txt", "w", encoding="utf-8") as f:
    f.write(f"Langchain version: {langchain.__version__}\n")
    f.write(f"Langchain path: {langchain.__file__}\n")
    try:
        dirname = os.path.dirname(langchain.__file__)
        f.write(f"Contents of {dirname}:\n")
        f.write(str(os.listdir(dirname)) + "\n")
    except Exception as e:
        f.write(f"Error listing dir: {e}\n")

    try:
        import langchain.chains
        f.write("langchain.chains exists\n")
    except ImportError as e:
        f.write(f"ImportError chains: {e}\n")

