from youtube_transcript_api import YouTubeTranscriptApi
import sys

try:
    api = YouTubeTranscriptApi()
    transcript = api.fetch(sys.argv[1])
    print(len(transcript))
    print(transcript[0])
except Exception as e:
    print(e)
