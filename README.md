# QueueLab · Interactive demo

[**Launch the demo**](https://belowalo.github.io/QueueLab-demo/) · [Four-minute walkthrough](https://belowalo.github.io/QueueLab-demo/walkthrough.html) · [Python research repository](https://github.com/belowalo/QueueLab)

Explore five questions about displayed liquidity using invented orders and forecasts. The browser recalculates each example as you change the inputs. All examples run locally in JavaScript.

## Start with the original bid

1. Start with 100 shares displayed at 100.00 PLN.
2. Check how many shares remain **at that price** after 30 seconds. A new bid at 100.01 PLN can improve the best quote even as the original bid loses depth.
3. Count 50 or fewer remaining shares as a depth loss. Compare the two probability forecasts against that same outcome.

A change in displayed quantity alone cannot tell you whether an order traded or was cancelled.

## Run offline

Download the repository, extract the files together and open `index.html`. The page uses `example.js` for its examples. Open `walkthrough.html` for the guided explanation.

For model fitting, reproducible tests and the separate 100 ms latency experiment, see [QueueLab](https://github.com/belowalo/QueueLab). This demo uses synthetic examples throughout.
