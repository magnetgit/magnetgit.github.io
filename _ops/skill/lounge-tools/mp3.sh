#!/usr/bin/env bash
# 배경음·효과음을 사이트 규격으로: 96kbps mp3, 소리 크기 -18 LUFS.  bash mp3.sh 입력.wav 출력.mp3
ffmpeg -y -i "$1" -af loudnorm=I=-18:TP=-1.5:LRA=11 -ac 2 -ar 44100 -b:a 96k "$2"
