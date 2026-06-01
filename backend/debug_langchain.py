
import langchain
import os
print(f"Langchain version: {langchain.__version__}")
print(f"Langchain path: {langchain.__file__}")
try:
    import langchain.chains
    print("langchain.chains exists")
    from langchain.chains import ConversationChain
    print("ConversationChain imported")
except ImportError as e:
    print(f"ImportError: {e}")
    # List directory of langchain
    dirname = os.path.dirname(langchain.__file__)
    print(f"Contents of {dirname}:")
    print(os.listdir(dirname))
