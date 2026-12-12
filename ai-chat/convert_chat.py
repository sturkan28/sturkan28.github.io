import json
from pathlib import Path


CHAT_DIRECTORY = Path(__file__).resolve().parent
OUTPUT_PATH = CHAT_DIRECTORY / "ai-chat.md"


def message_text(message):
    if not isinstance(message, dict):
        raise ValueError("A request is missing its message object.")

    parts = message.get("parts")
    if isinstance(parts, list):
        text_parts = []
        for part in parts:
            if not isinstance(part, dict):
                raise ValueError("A message part is not an object.")
            if isinstance(part.get("text"), str):
                text_parts.append(part["text"])
        if text_parts:
            return "\n".join(text_parts)

    text = message.get("text")
    if isinstance(text, str):
        return text
    raise ValueError("A request message has no text.")


def edit_path(part):
    uri = part.get("uri")
    if isinstance(uri, dict):
        for key in ("fsPath", "path", "external"):
            if isinstance(uri.get(key), str):
                return uri[key]
    elif isinstance(uri, str):
        return uri

    return None


def response_part_text(part):
    if not isinstance(part, dict):
        raise ValueError("A response part is not an object.")

    kind = part.get("kind")
    if kind == "toolInvocationSerialized":
        name = part.get("toolId")
        return "[Tool/edit: {}]".format(name if isinstance(name, str) else kind)

    if kind == "externalEdit":
        path = edit_path(part)
        return "[Tool/edit: {}]".format(path if path else kind)

    for key in ("value", "text"):
        if isinstance(part.get(key), str):
            return part[key]

    label = kind if isinstance(kind, str) else "non-text response"
    return "[Tool/edit: {}]".format(label)


def convert_chat(chat_number):
    chat_path = CHAT_DIRECTORY / "chat-{}.json".format(chat_number)
    with chat_path.open("r", encoding="utf-8") as chat_file:
        chat_data = json.load(chat_file)

    if not isinstance(chat_data, dict) or not isinstance(chat_data.get("requests"), list):
        raise ValueError("{} does not contain a requests array.".format(chat_path.name))

    sections = ["# Chat {}".format(chat_number)]
    for request_number, request in enumerate(chat_data["requests"], start=1):
        if not isinstance(request, dict):
            raise ValueError("{} has a request that is not an object.".format(chat_path.name))

        response = request.get("response")
        if not isinstance(response, list):
            raise ValueError("{} request {} has no response array.".format(
                chat_path.name, request_number
            ))

        response_parts = [response_part_text(part) for part in response]
        sections.extend([
            "## Request {}".format(request_number),
            message_text(request.get("message")),
            "### Response {}".format(request_number),
            "\n\n".join(response_parts),
        ])

    return "\n\n".join(sections), len(chat_data["requests"])


def main():
    converted = []
    exchange_counts = []
    exchange_total = 0
    for chat_number in range(1, 7):
        content, exchange_count = convert_chat(chat_number)
        converted.append(content)
        exchange_counts.append(exchange_count)
        exchange_total += exchange_count

    output = "\n\n".join(converted) + "\n"
    with OUTPUT_PATH.open("w", encoding="utf-8", newline="") as output_file:
        output_file.write(output)

    for chat_number, exchange_count in enumerate(exchange_counts, start=1):
        print("chat-{}.json: {} exchanges".format(chat_number, exchange_count))
    print("Total exchanges: {}".format(exchange_total))
    print("Output size: {} bytes".format(OUTPUT_PATH.stat().st_size))


if __name__ == "__main__":
    main()
