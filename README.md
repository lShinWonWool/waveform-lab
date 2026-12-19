# 파형 필터 설계 · 포커스 데스크

데스크톱 브라우저에서 index.html을 엽니다. 상대 경로로 구성한 정적 사이트입니다. 별도 빌드나 네트워크 연결 없이 동작합니다.

1. 합성 A(10 + 50 Hz), B(0.5 + 10 Hz), C(10 + 60 Hz) 또는 로컬 CSV로 파형과 단측 스펙트럼을 읽습니다.
2. 목표 설정에서 보존 및 저지 경계를 정합니다. A에서는 낮은 쪽 보존과 예시 목표를 선택해 보세요.
3. 먼저 2차 40 Hz를 적용해 저지 실패를 확인합니다. 이어서 자동 계산 후 다시 적용하고 응답 탭에서 30과 50 Hz를 비교합니다.
4. 코드 탭에서 Python 또는 Uno 예제를 다운로드합니다. Python 파일에는 원본 표본이 포함됩니다. 민감한 자료는 공유하지 마세요.

CSV는 UTF-8, 고유한 열 이름, 쉼표 구분, 따옴표 없는 형식입니다. 신호 열과 실제 Fs 또는 시간 열 및 단위가 필요합니다. 시간 열은 첫 간격 기준 상대 오차 0.001%까지 허용합니다. 분석 시간은 첫 표본부터 계산합니다. 진폭은 입력 단위를 유지합니다. Fs만 입력하면 기록 누락을 감지할 수 없습니다.

## 검증 범위

Chromium 하위 경로에서 원본 관찰, 목표 변경, 차단점 오류, 적용, 응답, 코드 생성과 Python 다운로드 및 실행을 확인했습니다. CSV의 NaN, 빈 신호, 시간 중복과 불균등을 거부했습니다. FFT의 DC·나이퀴스트 스케일 및 합성 A의 두 진폭을 검사했습니다.

Fs 250 Hz, 허용 손실 0.5 dB, 최소 감쇠 30 dB에서 SciPy 1.17과 비교했습니다. 아래 네 설계의 0.5~124.5 Hz 401개 균등점과 주요 경계에서 최대 절대 오차는 4×10⁻¹¹ dB 미만입니다. 이론적 영점은 유한 dB 비교에서 제외했습니다. 각 설계의 합성 A 전체 2,500점 순방향 출력을 비교했습니다.

|필터|보존 / 저지 Hz|결과|
|---|---|---|
|LPF|30 / 50|8차, 33.752764 Hz, 50 Hz에서 −33.04958 dB|
|HPF|20 / 8|5차, 16.323091 Hz, 8 Hz에서 −31.44286 dB|
|BPF|10–40 / 5·60|원형 7차, 실제 14차, 9.071810–43.388652 Hz|
|노치|1–30 / 50|Q 25, 49·51 Hz에서 −2.99249·−3.02797 dB|

초기 상태는 0입니다. 지연을 보정하지 않습니다. LPF 출력 마지막 5초에서 10·50 Hz 진폭은 약 100과 2.22598입니다. 화면의 전체 기록 FFT에는 초기 과도가 포함됩니다.

Uno R3는 합성 시험용입니다. 호스트 C++에서 시계와 직렬 포트를 모의하고 micros 롤오버를 포함한 2,500회 실행을 확인했습니다. 합성 A의 출력 로그와 배정밀도 기준 간 최대 차이는 네 사례에서 0.027 미만이었습니다. AVR 컴파일 및 보드 성능, 실제 시간 정확도, 모든 설계에서의 float32 오차는 검증하지 않았습니다. Mac과 Windows 실기 테스트도 수행하지 않았습니다.

## 공식 참고 문서

[buttord](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.buttord.html) · [butter](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.butter.html) · [iirnotch](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.iirnotch.html) · [freqz_sos](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.freqz_sos.html) · [sosfilt](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.sosfilt.html) · [micros](https://docs.arduino.cc/language-reference/en/functions/time/micros/) · [double](https://docs.arduino.cc/language-reference/en/variables/data-types/double/)
