# 数据、评分与图片来源

本页记录随游戏发布的静态快照。游戏运行和构建都不需要连接这些网站。

## 赛程和初始排名

[赛程文件](../src/data.js) 包含 2026/27 赛季 380 场比赛，日期按英国当地时间记录。前 16 轮的 160 场比赛附有比分。游戏用这些比分重新计算积分、净胜球、进球数和近期表现。其余比赛在开局后模拟。

- [英超官方赛程](https://www.premierleague.com/en/news/4675097/all-380-fixtures-2026-27) · [EPLNews 赛果](https://eplnews.com/premier-league-results/) · [PLStandings 第 16 轮积分榜](https://www.plstandings.com/table/2026-27/matchweek-16)
- [英超冬窗](https://www.premierleague.com/en/news/4508636/january-2027-transfer-window-all-you-need-to-know/) · [换人规则](https://www.premierleague.com/en/news/2555680) · [租借规则](https://www.premierleague.com/en/news/464747)
- [英冠积分榜参考](https://www.skysports.com/championship-table)

游戏将转会窗口映射到轮次。换人只在中场开放，未模拟额外脑震荡换人。后续赛季生成新的双循环赛程；由于缺少完整英冠阵容，暂保留现有 20 支球队，不模拟升降级。

## 球员与能力

| 文件 | 数据范围 |
| --- | --- |
| [roster.json](../data/roster.json) | 每支英超球队选取 20 人，共 400 人，赛季表现参考 [Fantasy Premier League](https://fantasy.premierleague.com/)。 |
| [europe.json](../data/europe.json) | 西甲、德甲、意甲和法甲共 76 家俱乐部的 605 名球员，资料参考 [ESPN](https://www.espn.com/soccer/)。 |
| [evidence.json](../data/evidence.json) | 计算能力所用的历史表现、出场样本和身价等摘要。 |
| [positionMeta.json](../data/positionMeta.json) | 有记录的球员位置和惯用脚资料。 |

历史参考包括 [FPL 历史数据](https://github.com/vaastav/Fantasy-Premier-League)、[五大联赛技术统计](https://www.kaggle.com/datasets/hubertsidorowicz/football-players-stats-2024-2025) 和 [Transfermarkt 历史数据集](https://github.com/dcaribou/transfermarkt-datasets)。

[评分模型](../src/rating.js) 根据球员表现估算六项能力，按位置加权得到基础总评。样本较少或缺项时会参考同位置平均水平。[位置模型](../src/position.js) 计算换位后的能力变化。[体力模型](../src/workload.js) 结合上场时间、位置、节奏和休息间隔，恢复趋势参考[足球赛后恢复研究](https://europepmc.org/article/MED/23046224)。

总评和体力为游戏自定义数值。俱乐部预算、合同期限、周薪、交易报价、事件对话和下一季预测均为模拟内容。

## 联赛个人榜单

首赛季的[逐场记录](../data/openingMatches.json)覆盖前 16 轮 160 场比赛，共 4,936 条出场记录。数据来自英超官方 FPL 的[轮次赛果](https://fantasy.premierleague.com/api/fixtures/?event=1)与[球员逐轮统计](https://fantasy.premierleague.com/api/event/1/live/)，链接以第一轮为例。接口会随赛季变化，游戏使用打包时的本地快照。

每场保存主客两组球员记录，依次为球员编号、分钟数、是否首发、进球、助攻、扑救、黄牌、红牌、乌龙球和零封。进球与助攻采用 FPL 口径。乌龙球列在触球球员所属一侧，计入对手比分。另有 85 名仅供历史战报和榜单展示的球员，不占可操作的球队阵容名额。82 人有官方头像，其他人显示姓名缩写。

[战报模块](../src/match-archive.js)根据进球、助攻、门将扑救、防守表现、出场时间、比赛结果及纪律记录估算历史比赛的评分。每场取评分最高者为全场最佳，同分先比较进球和助攻。场均分为每次出场评分的算术平均值，未出场不计。评分与全场最佳均为游戏指标。

从第 17 轮起，[赛季统计](../src/league-stats.js) 从主帅比赛的最终战报录入双方个人表现。其余比赛按实际模拟比分结算，根据当轮出场时段、位置熟练度和能力分配进球与助攻，门将扑救数按表现估算。已完赛的比赛不会因切换榜单而重新抽取结果。

旧存档会保留原比分、已有详细战报和原有球员累计数据。对只有赛果的已模拟场次，游戏会参照阵容和转会记录重建预计出场名单，标记为「旧档补算」。补算的进球者、助攻者、出场分钟、门将表现及纪律明细可能与原始赛季累计数据有差异。更新后完成的场次将保留逐场明细。

## 图片与使用说明

- 英超球员头像及队徽来自 Premier League。球队配色、头像和球场图在游戏中组合为各队主界面。
- 其余四个联赛的头像来自 [Fichajes](https://www.fichajes.com/) 和 [Sofascore](https://www.sofascore.com/)，各球员的来源链接见 [portraitCredits.json](../data/portraitCredits.json)。
- 队徽及球场照片的来源、署名与可用许可链接见 [artCredits.json](../data/artCredits.json)，也可以在游戏的 **玩法与数据 → 球员、球队与球场图片来源** 中查看。球场照片拍摄年份不一，埃弗顿主场采用建设期间的外景。
- 头像已转换为 WebP 以控制离线文件大小。截图来自本项目的实际模拟对局。

本仓库未授予统一的开源许可。队徽、商标、图片和数据分别归相关权利人所有。公开分享或再分发前，请逐项核对原始许可与署名要求。
