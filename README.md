# OBJ
模型审查
使用

方法1（需要python环境）：在根目录打开cmd（可以用右键点击空白处->在终端中打开；或在路径栏直接输入cmd并回车打开）

确认终端内路径无误后，执行语句：py -m http.server 8080

若成功，终端会输出Serving HTTP on :: port 8080 (http://[::]:8080/) ...

打开浏览器，在地址栏输入http://localhost:8080即可访问


方法2（需要VSCode和Live Server插件）

用VSCode打开项目文件夹，在index.html窗口点击右键 -> open with live server



------------------------------------------------------------------------------------------------------------------------------------


更新



将需要更新的模型从表格中选取对应的三项信息：

obj_code; discipline; tag_group(此三条同时作为.csv文件的表头)

如

[17b47a33c8c4a7f9096d889b1d5cea89fc4281d7ec193cbab618b0ede0efd1d7]	INSTRUMENT	CABLES

[ab671cdd886d8fe39a8d7c2753ee31d939d240c927e4dbcbead56da8ae927fea]	ELECTRICAL	Equipment

[597262b2a675094f29a8ee43a7b805830916ba5b1de072fb586ce82426fa0397]	PIPING	        ISOMETRICS

将这三列信息导入一个新的表格文件并保存

最终表格效果为：


obj_code								discipline	tag_group

[17b47a33c8c4a7f9096d889b1d5cea89fc4281d7ec193cbab618b0ede0efd1d7]	INSTRUMENT	CABLES

[ab671cdd886d8fe39a8d7c2753ee31d939d240c927e4dbcbead56da8ae927fea]	ELECTRICAL	Equipment

[597262b2a675094f29a8ee43a7b805830916ba5b1de072fb586ce82426fa0397]	PIPING	        ISOMETRICS


(！！！列顺序不能更改！！！否则无法正常读取数据)


点击excel左上角  文件 -> 左边栏  导出 -> 更改文件类型 -> CSV（逗号分隔）-> 另存为 ->

将导出的文件命名为models.csv

保存在根目录下，和models文件夹同级




