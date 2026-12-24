-- One settings row and three member seats. Names are set in the dashboard. Company planning data is not in this repository.
insert into public.settings (id) values (1);
insert into public.members (seat, role, display_name, scope, backup_seat) values
 ('A','shareholder','Shareholder A','Technology and product','B'),
 ('B','shareholder','Shareholder B','Commercial and supply chain','C'),
 ('C','shareholder','Shareholder C','Finance and administration','A');
