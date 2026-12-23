import urllib.request, json
import urllib.error

def main():
    url = "https://velvet-and-void.onrender.com/api/auth/forgot"
    data = json.dumps({"email": "thexzeditorofficial@gmail.com"}).encode()
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=15) as response:
            print("STATUS:", response.status)
    except urllib.error.HTTPError as error:
        print("HTTP ERROR:", error.code)
    except urllib.error.URLError:
        print("Network request failed.")


if __name__ == "__main__":
    main()
