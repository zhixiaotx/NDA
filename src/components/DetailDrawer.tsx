import React, { useEffect, useState } from 'react';
import { buildOfficialFallbackLink, lfDir, lfEnc, lfRaw, lfUrl } from '../lib/portalApi';
import type { AttachmentItem, ItemDetail, LocalMapData } from '../types/portal';

interface DetailDrawerProps {
  open: boolean;
  loading: boolean;
  error: boolean;
  item: ItemDetail | null;
  localmap: LocalMapData;
  onClose: () => void;
  onJumpSec: (sec: string) => void;
  onJumpOrg: (org: string) => void;
}

export const DetailDrawer: React.FC<DetailDrawerProps> = ({
  open,
  loading,
  error,
  item,
  localmap,
  onClose,
  onJumpSec,
  onJumpOrg,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [item?.i]);

  const localEntry = item && localmap.L ? localmap.L[item.i] : undefined;
  const attLocalMap = (item && localmap.A && localmap.A[item.i]) || {};

  const handleOpenLocal = (relPath: string) => {
    const url = lfUrl(relPath);
    if (!url) return;
    const w = window.open(url, '_blank');
    if (w) {
      try {
        w.opener = null;
      } catch {
        // ignore
      }
    } else {
      window.alert(
        '本机文件没打开？说明本机小服务没在跑：\n\n1）双击项目根目录的 start-portal.bat（黑窗口别关）；\n2）回到本页重新点一次。\n\n不想起服务，就点「复制路径」，粘到资源管理器地址栏直接打开。'
      );
    }
  };

  const handleCopyPath = (rawPath: string) => {
    if (!rawPath) return;
    const finish = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1100);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(rawPath).then(finish, () => {
        fallbackCopy(rawPath);
        finish();
      });
    } else {
      fallbackCopy(rawPath);
      finish();
    }
  };

  const fallbackCopy = (text: string) => {
    try {
      const t = document.createElement('textarea');
      t.value = text;
      t.style.position = 'fixed';
      t.style.left = '-9999px';
      document.body.appendChild(t);
      t.select();
      document.execCommand('copy');
      document.body.removeChild(t);
    } catch {
      // ignore
    }
  };

  return (
    <>
      <div className={`overlay${open ? ' on' : ''}`} id="overlay" onClick={onClose} />
      <aside className={`detail${open ? ' on' : ''}`} id="detail">
        <button className="close" onClick={onClose} type="button">
          ✕
        </button>

        {loading && (
          <div style={{ padding: '34px 6px', color: '#8A90A2', fontSize: 13 }}>正在读取…</div>
        )}

        {!loading && error && (
          <div style={{ padding: '34px 6px', color: '#B4472F', fontSize: 13 }}>
            这条没读出来，请刷新页面后再试。
          </div>
        )}

        {!loading && !error && item && (
          <>
            <h3>{item.t}</h3>
            <table className="kv">
              <tbody>
                <tr>
                  <td>发布日期</td>
                  <td>{item.d || '—'}</td>
                </tr>
                <tr>
                  <td>状态</td>
                  <td>{item.s || '—'}</td>
                </tr>
                <tr>
                  <td>类型</td>
                  <td>{item.k}</td>
                </tr>
                {item.w ? (
                  <tr>
                    <td>文号</td>
                    <td>{item.w}</td>
                  </tr>
                ) : null}
                <tr>
                  <td>发文机关</td>
                  <td>{item.o || item.c || '—'}</td>
                </tr>
                <tr>
                  <td>章</td>
                  <td>{item.ch || '—'}</td>
                </tr>
                {item.s2 && item.s2 !== item.sec ? (
                  <tr>
                    <td>节</td>
                    <td>{item.s2}</td>
                  </tr>
                ) : null}
                <tr>
                  <td>小节</td>
                  <td>{item.sec || '—'}</td>
                </tr>
                {(() => {
                  const officialHref =
                    item.link || buildOfficialFallbackLink(item.o || item.c, item.t, item.w);
                  return (
                    <tr>
                      <td>官方链接</td>
                      <td>
                        <a href={officialHref} target="_blank" rel="noopener noreferrer">
                          {officialHref}
                        </a>
                      </td>
                    </tr>
                  );
                })()}
                {localEntry ? (
                  <tr>
                    <td>本机文件</td>
                    <td className="lfc">
                      {localEntry.r ? (
                        <a
                          className="lfbtn"
                          href="javascript:void 0"
                          onClick={(e) => {
                            e.preventDefault();
                            handleOpenLocal(localEntry.r || '');
                          }}
                        >
                          打开 PDF
                        </a>
                      ) : null}
                      {localEntry.m ? (
                        <a
                          className="lfbtn"
                          href="javascript:void 0"
                          onClick={(e) => {
                            e.preventDefault();
                            handleOpenLocal(localEntry.m || '');
                          }}
                        >
                          打开 MD
                        </a>
                      ) : null}
                      <a
                        className="lfbtn lfcopy"
                        href="javascript:void 0"
                        onClick={(e) => {
                          e.preventDefault();
                          handleCopyPath(lfRaw(localEntry.r || localEntry.m).replace(/"/g, ''));
                        }}
                      >
                        {copied ? '已复制' : '复制路径'}
                      </a>
                      <span className="lfw">
                        本机文件 · {lfDir(localEntry.r || localEntry.m)} · 打不开就双击 start-portal.bat
                      </span>
                    </td>
                  </tr>
                ) : null}
                <tr>
                  <td>表内行号</td>
                  <td>r{item.row}</td>
                </tr>
              </tbody>
            </table>

            {item.atts && item.atts.length > 0 && (
              <div className="sec">
                <h4>附件（{item.atts.length}）</h4>
                <ul className="att">
                  {item.atts.map((a, idx) => {
                    const obj: AttachmentItem = typeof a === 'string' ? { name: a, url: '' } : a;
                    const rn = String(obj.name || a);
                    const nm = rn.replace(/\.(pdf|docx?|xlsx?|zip|rar|wps|et|md)$/i, '');
                    const href = (obj.url || '').trim() || item.link || '';
                    const localAttRel = attLocalMap[rn];
                    return (
                      <li key={`${rn}-${idx}`}>
                        <span className="an">
                          {href ? (
                            <a href={href} target="_blank" rel="noopener noreferrer" title="打开附件">
                              {nm}
                            </a>
                          ) : (
                            nm
                          )}
                        </span>
                        {href ? (
                          <a className="go" href={href} target="_blank" rel="noopener noreferrer">
                            下载
                          </a>
                        ) : null}
                        {localAttRel ? (
                          <a
                            className="go lfgo"
                            href="javascript:void 0"
                            data-f={lfEnc(localAttRel)}
                            title="打开本机文件（需先双击 start-portal.bat）"
                            onClick={(e) => {
                              e.preventDefault();
                              handleOpenLocal(localAttRel);
                            }}
                          >
                            本机
                          </a>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {item.sum ? (
              <div className="sec">
                <h4>内容说明</h4>
                <div className="fulltext">{item.sum}</div>
              </div>
            ) : null}

            <div className="sec">
              <h4>快速定位</h4>
              <div className="chips">
                <button
                  type="button"
                  className="chip"
                  onClick={() => onJumpSec(item.sec || item.s2 || '')}
                >
                  同章节法规
                </button>
                <button
                  type="button"
                  className="chip"
                  onClick={() => onJumpOrg(item.o || item.c || '')}
                >
                  同机关法规
                </button>
              </div>
            </div>
          </>
        )}
      </aside>
    </>
  );
};
